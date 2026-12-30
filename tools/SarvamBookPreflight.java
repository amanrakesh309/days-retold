import com.twisteddiary.budget.*;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.story.StoryContracts.*;
import java.nio.file.*;
import java.util.*;
import tools.jackson.databind.json.JsonMapper;

/** Offline forecast, disposable-ledger check and stdin-only temporary password hashing. No provider client. */
class SarvamBookPreflight {
    public static void main(String[] args) throws Exception {
        var json = JsonMapper.builder().build();
        switch (args[0]) {
            case "hash" -> {
                String password = new java.io.BufferedReader(new java.io.InputStreamReader(System.in)).readLine();
                if (password == null || password.length() < 32) throw new IllegalArgumentException("TEMPORARY_PASSWORD_REQUIRED");
                System.out.print(org.springframework.security.crypto.factory.PasswordEncoderFactories.createDelegatingPasswordEncoder().encode(password));
            }
            case "ledger" -> {
                try (var ledger = SpendingLedger.open(Path.of(args[1]), Path.of(args[2]), UUID.fromString(args[3]))) {
                    var state = ledger.status();
                    if (!state.available() || state.stopped() || state.operationCount() != Long.parseLong(args[5])
                        || state.allowances().get(Allowance.INTEGRATION).reserved() != Long.parseLong(args[4])) throw new IllegalStateException("LEDGER_BASELINE_CHANGED");
                    System.out.print("RETAINED_LEDGER_COPY_VERIFIED");
                }
            }
            case "forecast" -> {
                var fixture = json.readTree(Files.readAllBytes(Path.of(args[1])));
                String maximum = "😀";
                var fact = new Fact(FactKind.OBJECT, maximum.repeat(80), maximum.repeat(160));
                var opening = new RecentChapter(maximum.repeat(80), maximum.repeat(160));
                var prices = new PriceBounds(Map.of(), new PriceBounds.Rate(20, 1, 0), new PriceBounds.Rate(50, 1, 0));
                var bounds = new ArrayList<Long>();
                for (var row : fixture.get("entries")) {
                    RequiredDetail required = row.get("detail").isNull() ? null : new RequiredDetail(
                        FactKind.valueOf(row.at("/detail/kind").asString().toUpperCase(Locale.ROOT)), row.at("/detail/name").asString());
                    var request = new Request(row.get("original").asString(), Style.FANTASY, Language.EN_IN,
                        new Context(fixture.get("world").asString(), maximum.repeat(80), List.of(fact, fact, fact), maximum.repeat(240), maximum.repeat(160),
                            null, required, List.of(opening, opening, opening), Collections.nCopies(3, maximum.repeat(160)), maximum.repeat(160)));
                    bounds.add(prices.story(SarvamRehearsal.storyBound(request), 768));
                }
                System.out.print(json.writeValueAsString(Map.of("maximumReservedSubunits", bounds.stream().mapToLong(Long::longValue).sum(),
                    "perRequestUpperBounds", bounds, "requests", bounds.size(), "providerRequests", 0,
                    "method", "Complete encoded prompt bound with maximum four-byte context characters; twice verified public token rates; 768 billed output tokens.")));
            }
            default -> throw new IllegalArgumentException("UNKNOWN_PREFLIGHT_MODE");
        }
    }
}
