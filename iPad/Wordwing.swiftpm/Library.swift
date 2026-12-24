import SwiftUI
import AVFoundation
import UniformTypeIdentifiers

struct Movie: Codable, Identifiable {
    var id = UUID()
    var title: String
    var path: String
    var remote: Bool = false
    var subject: String = ""
    var demo: Bool = false
    var url: URL? {
        if demo {return Bundle.module.url(forResource:path,withExtension:"mp4",subdirectory:"Board/lessons")}
        if remote {return URL(string:path)}
        return Library.root.appendingPathComponent(path)
    }
}
struct Catalog: Codable {
    var movies = [Movie]()
    var learning = Learning()
    var enabled = false
}
final class Library: ObservableObject {
    static let root = FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("Wordwing",isDirectory:true)
    static let index = root.appendingPathComponent("catalog.json")
    @Published var data = Catalog()
    @Published var problem = ""
    @Published var copying = false
    private var writable = true
    init(){
        do {
            var folder = Self.root
            try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
            var attrs=URLResourceValues()
            attrs.isExcludedFromBackup=true
            try folder.setResourceValues(attrs)
            if FileManager.default.fileExists(atPath:Self.index.path){
                data=try JSONDecoder().decode(Catalog.self,from:Data(contentsOf:Self.index))
            }else{
                data.movies=["cat","mat","sun"].map{Movie(title:$0.capitalized,path:$0,subject:$0,demo:true)}
                save()
            }
        }catch{writable=false;problem="Could not open local library. Your existing files have been left alone."}
    }
    @discardableResult func save()->Bool {
        guard writable else{return false}
        do {try JSONEncoder().encode(data).write(to:Self.index,options:[.atomic,.completeFileProtection]);return true}
        catch {problem="Could not save changes. Check available iPad storage.";return false}
    }
    func add(_ m:Movie){
        data.movies.insert(m,at:0)
        if !save(){data.movies.removeFirst()}
    }
    func addLink(_ raw:String,title:String,subject:String)->Bool{
        guard let u=URL(string:raw.trimmingCharacters(in:.whitespacesAndNewlines)),
              u.scheme?.lowercased()=="https", u.host != nil, u.user==nil,u.password==nil,
              ["mp4","m4v","mov","m3u8"].contains(u.pathExtension.lowercased()),!title.isEmpty else {
            problem="Use a name and a direct HTTPS video or HLS link from a source you trust.";return false
        }
        add(Movie(title:title,path:u.absoluteString,remote:true,subject:subject));return true
    }
    @MainActor func copy(_ url:URL, title:String,subject:String) async {
        copying=true;defer{copying=false}
        let path=UUID().uuidString+"."+url.pathExtension
        let dest=Self.root.appendingPathComponent(path)
        do{
            try await Task.detached {
                let access=url.startAccessingSecurityScopedResource()
                defer{if access{url.stopAccessingSecurityScopedResource()}}
                try FileManager.default.copyItem(at:url,to:dest)
            }.value
            let asset=AVURLAsset(url:dest)
            guard try await asset.load(.isPlayable) else {throw CocoaError(.fileReadUnsupportedScheme)}
            add(Movie(title:title.isEmpty ? url.deletingPathExtension().lastPathComponent:title,path:path,subject:subject))
            if !data.movies.contains(where:{$0.path==path}){try? FileManager.default.removeItem(at:dest)}
        }catch{try? FileManager.default.removeItem(at:dest);problem="Could not import. Try a compatible video in Files and check free space."}
    }
    func remove(_ movie:Movie){
        let before=data
        data.learning.scenes.removeAll{$0.movie==movie.id}
        data.movies.removeAll{$0.id==movie.id}
        guard save() else{data=before;return}
        if !movie.remote && !movie.demo, let url=movie.url {
            do{try FileManager.default.removeItem(at:url)}catch{problem="Could not delete the imported copy."}
        }
    }
}
func clock(_ seconds:Double)->String {
    let n=seconds.isFinite ? Int(max(0,seconds)):0
    return String(format:"%d:%02d",n/60,n%60)
}
struct Poster:View {
    let movie: Movie
    var at: Double = 0
    @State private var image:UIImage?
    var body:some View{
        ZStack {
            Color(red:0.86,green:0.93,blue:1)
            if let image {Image(uiImage:image).resizable().scaledToFit()}
            else { Image(systemName:movie.remote ? "play.tv.fill":"film.fill").font(.system(size:54)).foregroundStyle(.blue) }
        }.frame(height:150).clipShape(RoundedRectangle(cornerRadius:18))
        .task(id:movie.id.uuidString+String(at)){
            image=nil
            guard !movie.remote, let url=movie.url else{return}
            let gen=AVAssetImageGenerator(asset:AVURLAsset(url:url))
            gen.appliesPreferredTrackTransform=true
            gen.maximumSize=CGSize(width:480,height:300)
            if let result=try? await gen.image(at:CMTime(seconds:at,preferredTimescale:600)),!Task.isCancelled{
                image=UIImage(cgImage:result.image)
            }
        }
    }
}
