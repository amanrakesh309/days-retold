package com.twisteddiary.budget;

import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermission;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Explicit standalone operator command. No Spring, provider, key, content, refund or new grant. */
public final class BudgetReview {
    private static final Set<String> FIELDS=Set.of("schemaVersion","approved","decision","reviewId","issuedAt","expiresAt",
        "databaseBase","anchor","ledgerId","expectedSequence","expectedOperations","integrationReservedSubunits",
        "betaReservedSubunits","demoReservedSubunits","expectedStopReason");
    private static final JsonMapper JSON=JsonMapper.builder().enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
        .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).build();
    private BudgetReview() {}
    static String run(Path file,boolean apply,Clock clock) {
        try {
            if (!file.isAbsolute() || !file.normalize().equals(file)) throw invalid();
            byte[] bytes=privateBytes(file);JsonNode root=JSON.readTree(bytes);
            if (!root.isObject() || !root.propertyNames().equals(FIELDS)) throw invalid();
            if (number(root,"schemaVersion")!=1 || !"RETAIN_ALL_RESERVATIONS".equals(text(root,"decision"))
                    || !"UNCERTAIN_DEBIT".equals(text(root,"expectedStopReason"))) throw invalid();
            if (!root.path("approved").isBoolean()) throw invalid();
            if (!root.path("approved").booleanValue()) {
                if (apply) throw new BudgetFailure("BUDGET_REVIEW_APPROVAL_REQUIRED",503);
                return "BUDGET_REVIEW_APPROVAL_REQUIRED_NO_MUTATION";
            }
            UUID.fromString(text(root,"reviewId"));UUID ledgerId=UUID.fromString(text(root,"ledgerId"));
            Instant issued=Instant.parse(text(root,"issuedAt")),expires=Instant.parse(text(root,"expiresAt")),now=clock.instant();
            if (now.isBefore(issued) || !now.isBefore(expires) || !expires.isAfter(issued)
                    || Duration.between(issued,expires).compareTo(Duration.ofMinutes(30))>0) throw invalid();
            long sequence=number(root,"expectedSequence"),operations=number(root,"expectedOperations");
            if (sequence<0 || operations<=0) throw invalid();
            Map<Allowance,Long> amounts=Map.of(Allowance.INTEGRATION,number(root,"integrationReservedSubunits"),
                Allowance.BETA,number(root,"betaReservedSubunits"),Allowance.DEMONSTRATION,number(root,"demoReservedSubunits"));
            for (Allowance allowance:Allowance.values()) if (amounts.get(allowance)<0 || amounts.get(allowance)>allowance.ceiling()) throw invalid();
            Path database=absolute(text(root,"databaseBase")),anchor=absolute(text(root,"anchor"));
            Path receipt=file.resolveSibling("budget-review-receipt.json");
            if (Files.exists(receipt,LinkOption.NOFOLLOW_LINKS)) throw new BudgetFailure("BUDGET_REVIEW_ALREADY_ATTEMPTED",503);
            if (!apply) return "BUDGET_REVIEW_METADATA_READY_NO_MUTATION";
            if (!Arrays.equals(bytes,privateBytes(file))) throw invalid();
            // Create the durable no-replay marker before opening or changing the real ledger.
            Files.createFile(receipt,PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")));
            Files.writeString(receipt,"{\"status\":\"REVIEW_ATTEMPTED\",\"reservationsRetained\":true,\"paidRequests\":0}\n");
            try (var ledger=SpendingLedger.open(database,anchor,ledgerId)) {
                if (!Arrays.equals(bytes,privateBytes(file)) || !clock.instant().isBefore(expires)) throw invalid();
                ledger.continueAfterReview(sequence,operations,amounts);
                try {
                    Files.writeString(receipt,JSON.writeValueAsString(Map.of("status","REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS",
                        "expectedPreviousSequence",sequence,"nextSequence",Math.addExact(sequence,1),"operationCount",operations,
                        "integrationReservedSubunits",amounts.get(Allowance.INTEGRATION),"paidRequests",0))+"\n");
                } catch (Exception failure) {
                    ledger.stop(null,StopReason.UNCERTAIN_DEBIT);throw invalid();
                }
            }
            return "BUDGET_REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS";
        } catch (BudgetFailure failure) { throw failure; }
        catch (Exception ignored) { throw invalid(); }
    }
    private static byte[] privateBytes(Path file) throws Exception {
        if (!Files.isRegularFile(file,LinkOption.NOFOLLOW_LINKS) || Files.size(file)<2 || Files.size(file)>8192) throw invalid();
        var permissions=Files.getPosixFilePermissions(file,LinkOption.NOFOLLOW_LINKS);
        if (!Set.of(PosixFilePermission.OWNER_READ,PosixFilePermission.OWNER_WRITE).containsAll(permissions)
                || !permissions.contains(PosixFilePermission.OWNER_READ)) throw invalid();
        try (var stream=Files.newInputStream(file,LinkOption.NOFOLLOW_LINKS)) {
            byte[] bytes=stream.readNBytes(8193);if (bytes.length>8192) throw invalid();return bytes;
        }
    }
    private static Path absolute(String value) {Path path=Path.of(value);if(!path.isAbsolute()||!path.normalize().equals(path))throw invalid();return path;}
    private static String text(JsonNode root,String field) {var value=root.get(field);if(value==null||!value.isString()||value.stringValue().isBlank()||value.stringValue().length()>4096||value.stringValue().chars().anyMatch(c->c<32||c==127))throw invalid();return value.stringValue();}
    private static long number(JsonNode root,String field) {var value=root.get(field);if(value==null||!value.isIntegralNumber()||!value.canConvertToLong())throw invalid();return value.longValue();}
    private static BudgetFailure invalid() {return new BudgetFailure("BUDGET_REVIEW_INVALID",503);}
    public static void main(String[] args) {
        try {
            if(args.length!=1 || !(args[0].startsWith("--check=")||args[0].startsWith("--apply=")))throw invalid();
            boolean apply=args[0].startsWith("--apply=");
            System.out.println(run(Path.of(args[0].substring(args[0].indexOf('=')+1)),apply,Clock.systemUTC()));
        } catch (BudgetFailure failure) {System.err.println(failure.code());System.exit(1);}
        catch (Exception ignored) {System.err.println("BUDGET_REVIEW_INVALID");System.exit(1);}
    }
}
