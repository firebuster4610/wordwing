// swift-tools-version: 5.9
import PackageDescription
import AppleProductTypes
let package = Package(name: "Wordwing", platforms: [.iOS("17.0")], products: [
    .iOSApplication(name: "Wordwing", targets: ["AppModule"],
        bundleIdentifier: "io.github.firebuster4610.wordwing",
        displayVersion: "1.0", bundleVersion: "1",
        appIcon: .placeholder(icon: .pencil), accentColor: .presetColor(.blue),
        supportedDeviceFamilies: [.pad],
        supportedInterfaceOrientations: [.portrait,.landscapeLeft,.landscapeRight,.portraitUpsideDown(.when(deviceFamilies: [.pad]))],
        capabilities: [.microphone(purposeString: "Use Talk only when you ask to match a sound.")])
], targets: [.executableTarget(name: "AppModule", path: ".", resources: [.copy("Board")])])
