import SwiftUI
import WebKit
import UniformTypeIdentifiers

@main struct WordwingApp:App {
    @StateObject private var library=Library()
    var body:some SwiftUI.Scene {
        WindowGroup{Root().environmentObject(library)}
    }
}

struct Board:UIViewRepresentable {
    class Delegate:NSObject,WKNavigationDelegate,WKUIDelegate {
        func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
            guard let u=action.request.url else{decisionHandler(.cancel);return}
            if u.isFileURL{decisionHandler(.allow);return}
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated && u.scheme=="https"{UIApplication.shared.open(u)}
        }
    }
    func makeCoordinator()->Delegate{Delegate()}
    func makeUIView(context:Context)->WKWebView{
        let c=WKWebViewConfiguration()
        c.allowsInlineMediaPlayback=true
        let view=WKWebView(frame:.zero,configuration:c)
        view.navigationDelegate=context.coordinator
        view.uiDelegate=context.coordinator
        if let url=Bundle.main.url(forResource:"index",withExtension:"html",subdirectory:"Board"){
            view.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
        }
        return view
    }
    func updateUIView(_ view:WKWebView,context:Context){}
}
struct OpenMovie:Identifiable{let id=UUID();var movie:Movie;var scene:Scene?}
struct Root:View{
    @EnvironmentObject var library:Library
    @State private var playing:OpenMovie?
    @State private var parent=false
    let columns=[GridItem(.adaptive(minimum:205),spacing:18)]
    var favorites:[Scene]{library.data.learning.scenes.filter{$0.favorite}}
    var body:some View{
        TabView{
            NavigationStack{
                ScrollView{
                    VStack(alignment:.leading,spacing:16){
                        if library.data.enabled && !favorites.isEmpty{
                            Text("Play again").font(.title.bold())
                            LazyVGrid(columns:columns,spacing:18){
                                ForEach(favorites){s in
                                    if let m=library.data.movies.first(where:{$0.id==s.movie}){tile(m,s)}
                                }
                            }
                        }
                        Text("My videos").font(.largeTitle.bold())
                        LazyVGrid(columns:columns,spacing:18){
                            ForEach(library.data.movies){m in tile(m,nil)}
                        }
                    }.padding(22)
                }.background(Color(red:0.91,green:0.96,blue:1))
                .toolbar{
                    ToolbarItem(placement:.topBarLeading){Label("Wordwing",systemImage:"bird.fill").font(.title2.bold()).foregroundStyle(.blue)}
                    ToolbarItem(placement:.topBarTrailing){Button("Set up",systemImage:"gearshape"){parent=true}}
                }
            }.tabItem{Label("Watch",systemImage:"play.rectangle.fill")}
            Board().tabItem{Label("Talk & spell",systemImage:"text.bubble.fill")}
        }
        .fullScreenCover(item:$playing){p in Watch(movie:p.movie,clip:p.scene)}
        .sheet(isPresented:$parent){Setup()}
        .alert("Wordwing",isPresented:Binding(get:{!parent && !library.problem.isEmpty},set:{if !$0{library.problem=""}})){Button("OK"){} } message:{Text(library.problem)}
    }
    func tile(_ m:Movie,_ s:Scene?)->some View{
        Button{playing=OpenMovie(movie:m,scene:s)}label:{
            VStack{
                Poster(movie:m,at:s?.start ?? 0)
                Text(s.flatMap{$0.label.isEmpty ? nil:$0.label} ?? m.title).font(.title2.bold()).lineLimit(1)
                if let s{Label(videoClock(s.start)+" – "+videoClock(s.end),systemImage:"repeat").font(.headline)}
            }.padding(10).background(.white,in:RoundedRectangle(cornerRadius:22)).foregroundStyle(Color(red:0.09,green:0.2,blue:0.4)).shadow(color:.blue.opacity(0.12),radius:5,y:4)
        }.buttonStyle(.plain)
    }
}

struct Setup:View{
    @EnvironmentObject var library:Library
    @Environment(\.dismiss) var dismiss
    @State private var title=""
    @State private var url=""
    @State private var subject=""
    @State private var files=false
    @State private var clear=false
    @State private var removing:Movie?
    var body:some View{
        NavigationStack{
            Form{
                Section("Learning"){
                    Toggle("Learn from rewinds",isOn:$library.data.enabled).onChange(of:library.data.enabled){_,_ in _ = library.save()}
                    Text("Three intentional returns to the same spot after watching again create a tile. Loops never count. Only this native Watch player learns. Counts, scene times and word choices stay here. Turning this off hides favorites and pauses learning.")
                    Button("Clear learned scenes and choices",role:.destructive){clear=true}
                }
                Section("Add a video"){
                    TextField("Title",text:$title)
                    TextField("Related words, separated by commas",text:$subject)
                    Button(library.copying ? "Copying…":"Choose from Files"){files=true}.disabled(library.copying)
                    TextField("Direct HTTPS video link",text:$url).textInputAutocapitalization(.never).autocorrectionDisabled()
                    Button("Add stream"){if library.addLink(url,title:title,subject:subject){url="";title="";subject=""}}
                    Text("Use authorized MP4, MOV or on-demand HLS links. The host receives playback requests. Never enter passwords or private access tokens. For streaming service bookmarks use Talk & spell → Watch → Set up videos.")
                }
                if !library.problem.isEmpty{Text(library.problem).foregroundStyle(.red)}
                Section("Favorite scenes"){
                    ForEach($library.data.learning.scenes){ binding in
                        SceneEditor(entry:binding)
                    }
                }
                Section("Videos"){
                    ForEach(library.data.movies){m in
                        HStack{Text(m.title);Spacer();if !m.demo{Button("Remove",role:.destructive){removing=m}}}
                    }
                }
            }
            .navigationTitle("Set up Wordwing")
            .toolbar{Button("Done"){dismiss()}.disabled(library.copying)}
            .onDisappear{_ = library.save()}
            .interactiveDismissDisabled(library.copying)
            .fileImporter(isPresented:$files,allowedContentTypes:[.movie]){result in
                switch result{
                case .success(let f):Task{await library.copy(f,title:title,subject:subject);title="";subject=""}
                case .failure:library.problem="Could not open that file."
                }
            }
            .confirmationDialog("Clear learned times, choices and scene labels?",isPresented:$clear,titleVisibility:.visible){
                Button("Clear learning",role:.destructive){library.data.learning=Learning();library.save()}
            }
            .confirmationDialog("Remove this video and its scenes from Wordwing?",isPresented:Binding(get:{removing != nil},set:{if !$0{removing=nil}}),titleVisibility:.visible,presenting:removing){m in
                Button("Remove",role:.destructive){library.remove(m)}
            }
        }
    }
}

struct SceneEditor:View {
    @Binding var entry:Scene
    @EnvironmentObject var library:Library
    private var heading:String {
        let movieID=entry.movie
        let name=library.data.movies.first(where:{ m in m.id == movieID })?.title ?? "My video"
        let interval=videoClock(entry.start)+" – "+videoClock(entry.end)
        return name+" · "+interval
    }
    var body:some View {
        if entry.returns>=3{
            VStack(alignment:.leading){
                Text(heading)
                TextField("Scene name",text:$entry.label)
                TextField("Scene words, separated by commas",text:$entry.tags)
                Toggle("Hide this scene",isOn:$entry.blocked)
            }
        }
    }
}
