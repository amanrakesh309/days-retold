import Foundation
import AVFoundation
import QuartzCore
import CoreText
let source=AVURLAsset(url:URL(fileURLWithPath:CommandLine.arguments[1]))
let tracks=try await source.loadTracks(withMediaType:.video)
guard let track=tracks.first else {exit(2)}
let duration=try await source.load(.duration)
let size=try await track.load(.naturalSize)
guard Int(size.width)==1312 && Int(size.height)==1028 && CMTimeGetSeconds(duration)>=20 else {exit(3)}
let video=AVMutableVideoComposition()
video.renderSize=CGSize(width:1200,height:796)
video.frameDuration=CMTime(value:1,timescale:30)
let instruction=AVMutableVideoCompositionInstruction()
instruction.timeRange=CMTimeRange(start:.zero,duration:duration)
let layer=AVMutableVideoCompositionLayerInstruction(assetTrack:track)
layer.setTransform(CGAffineTransform(translationX:-56,y:-158),at:.zero)
instruction.layerInstructions=[layer]
video.instructions=[instruction]
let parent=CALayer();parent.frame=CGRect(x:0,y:0,width:1200,height:796)
let picture=CALayer();picture.frame=parent.bounds;parent.addSublayer(picture)
let colorSpace=CGColorSpaceCreateDeviceRGB()
guard let context=CGContext(data:nil,width:1200,height:34,bitsPerComponent:8,bytesPerRow:0,space:colorSpace,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue) else {exit(5)}
context.setFillColor(CGColor(gray:0.08,alpha:0.95));context.fill(CGRect(x:0,y:0,width:1200,height:34))
let font=CTFontCreateWithName("HelveticaNeue-Medium" as CFString,18,nil)
let attributed=NSAttributedString(string:"Fictional demo · saved live Sarvam 105B result",attributes:[NSAttributedString.Key(kCTFontAttributeName as String):font,NSAttributedString.Key(kCTForegroundColorAttributeName as String):CGColor(gray:1,alpha:1)])
let line=CTLineCreateWithAttributedString(attributed)
let textWidth=CTLineGetTypographicBounds(line,nil,nil,nil)
context.textPosition=CGPoint(x:(1200-textWidth)/2,y:10);CTLineDraw(line,context)
guard let image=context.makeImage() else {exit(6)}
let banner=CALayer();banner.frame=CGRect(x:0,y:762,width:1200,height:34);banner.contents=image;parent.addSublayer(banner)
video.animationTool=AVVideoCompositionCoreAnimationTool(postProcessingAsVideoLayer:picture,in:parent)
guard let exporter=AVAssetExportSession(asset:source,presetName:AVAssetExportPresetHighestQuality) else {exit(4)}
exporter.videoComposition=video
exporter.timeRange=CMTimeRange(start:CMTime(seconds:5,preferredTimescale:600),duration:CMTime(seconds:15,preferredTimescale:600))
exporter.shouldOptimizeForNetworkUse=true
let output=URL(fileURLWithPath:CommandLine.arguments[2])
try await exporter.export(to:output,as:.mp4)
let final=AVURLAsset(url:output)
print("FINAL_SECONDS=\(CMTimeGetSeconds(try await final.load(.duration)))")
print("FINAL_AUDIO_TRACKS=\(try await final.loadTracks(withMediaType:.audio).count)")
print("FINAL_DIMENSIONS=\(video.renderSize)")
print("Continuous source seconds 5–20; browser chrome cropped; saved-result label added. No synthetic UI or generation transition.")
