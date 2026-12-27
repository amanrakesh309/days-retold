import Foundation
import AVFoundation
import ImageIO
import UniformTypeIdentifiers
let sourceURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])
let framesURL = URL(fileURLWithPath: CommandLine.arguments[3], isDirectory: true)
try FileManager.default.createDirectory(at: framesURL, withIntermediateDirectories: true)
let asset = AVURLAsset(url: sourceURL)
let duration = try await asset.load(.duration)
let videos = try await asset.loadTracks(withMediaType: .video)
let audios = try await asset.loadTracks(withMediaType: .audio)
guard let video = videos.first else { fatalError("No video track") }
let size = try await video.load(.naturalSize)
print("SOURCE_DURATION_SECONDS=\(CMTimeGetSeconds(duration))")
print("VIDEO_DIMENSIONS=\(Int(size.width))x\(Int(size.height))")
print("AUDIO_TRACKS=\(audios.count)")
let generator = AVAssetImageGenerator(asset: asset)
generator.appliesPreferredTrackTransform = true
generator.requestedTimeToleranceBefore = .zero
generator.requestedTimeToleranceAfter = .zero
for second in [0.0, 3.0, 6.0, 9.0, 12.0, 14.5] {
 let frame = try await generator.image(at: CMTime(seconds: second, preferredTimescale: 600))
 let url = framesURL.appendingPathComponent(String(format: "frame-%04.1f.png", second))
 guard let destination = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { fatalError("No image destination") }
 CGImageDestinationAddImage(destination, frame.image, nil)
 guard CGImageDestinationFinalize(destination) else { fatalError("Frame write failed") }
 print("FRAME=\(url.path)")
}
guard let exporter = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetPassthrough) else { fatalError("No exporter") }
exporter.timeRange = CMTimeRange(start: .zero, duration: CMTimeMinimum(duration, CMTime(seconds:15,preferredTimescale:600)))
try await exporter.export(to: outputURL, as: .mp4)
let result = AVURLAsset(url: outputURL)
print("MP4_DURATION_SECONDS=\(CMTimeGetSeconds(try await result.load(.duration)))")
print("MP4_FILE=\(outputURL.path)")
