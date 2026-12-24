import SwiftUI
import AVKit
import AVFoundation
import Combine

struct Screen:UIViewRepresentable{
    let player:AVPlayer
    class Surface:UIView{
        override class var layerClass:AnyClass{AVPlayerLayer.self}
    }
    func makeUIView(context:Context)->Surface{
        let view=Surface()
        view.backgroundColor = .black
        (view.layer as? AVPlayerLayer)?.player=player
        return view
    }
    func updateUIView(_ view:Surface,context:Context){}
}

struct Watch:View {
    @EnvironmentObject var library:Library
    @Environment(\.dismiss) var dismiss
    @Environment(\.scenePhase) var phase
    let movie:Movie
    let clip:Scene?
    @State private var player=AVPlayer()
    @State private var speaker=AVSpeechSynthesizer()
    @State private var time=0.0
    @State private var duration=0.0
    @State private var anchor=0.0
    @State private var loop=false
    @State private var dragging=false
    @State private var running=false
    @State private var error=""
    @State private var pending:Double?
    @State private var resumeAfterDrag=false
    @State private var dragFrom=0.0
    @State private var seeking=false
    @State private var serial=0
    @State private var expanded=false
    private let tick=Timer.publish(every:0.2,on:.main,in:.common).autoconnect()
    var scene:Scene? {
        guard library.data.enabled else{return nil}
        return library.data.learning.scenes.filter{$0.movie==movie.id && !$0.blocked && time >= $0.start && time < $0.end}.max{$0.start<$1.start}
    }
    var beginning:Double {clip?.start ?? 0}
    var finish:Double {min(clip?.end ?? duration,duration)}
    var words:[String] {
        var list=["I like this","Funny","Too loud","Help","More","Different","All done","No"]
        if let s=scene,s.favorite{for w in s.suggestions where !list.contains(w){list.append(w)}}
        for tag in movie.subject.split(separator:",").prefix(3){
            let word=tag.trimmingCharacters(in:.whitespaces)
            if !word.isEmpty && !list.contains(word){list.append(word)}
        }
        if expanded{ for w in ["Dance","Song","Fast","Slow","Loud","Quiet","Scared","Watch with me","My favorite","One more time"] where !list.contains(w){list.append(w)} }
        return list
    }
    func seek(_ to:Double,user:Bool,play:Bool,from:Double?=nil){
        if user{speaker.stopSpeaking(at:.immediate)}
        let destination=max(0,min(duration,to))
        let origin=from ?? time
        pending=nil
        if user && library.data.enabled && origin-destination >= 2 {pending=origin}
        if destination < beginning || destination >= finish {loop=false}
        serial+=1
        let ticket=serial
        time=destination;anchor=destination;seeking=true
        player.pause()
        player.seek(to:CMTime(seconds:destination,preferredTimescale:600),toleranceBefore:.zero,toleranceAfter:.zero){ok in
            DispatchQueue.main.async{
                guard ticket==serial else{return}
                seeking=false
                guard ok else{pending=nil;return}
                if play && phase == .active{player.play()}
            }
        }
    }
    func refresh(){
        if player.currentItem?.status == .failed {error="This video cannot play. Check the file or stream.";return}
        guard !dragging && !seeking else{return}
        let t=player.currentTime().seconds
        guard t.isFinite else{return}
        time=t;running=player.rate>0
        if library.data.enabled,let from=pending,t-anchor>=1.1 {
            pending=nil
            _=library.data.learning.rewind(movie.id,from:from,to:anchor)
            library.save()
        }
        if loop && duration>0 && (running || t>=duration-0.01) && t>=finish-0.06 {seek(beginning,user:false,play:true)}
    }
    func symbol(_ w:String)->String{
        let signs=["I like this":"❤️","Funny":"😂","Too loud":"🔉","Help":"🙋","More":"➕","Different":"🔀","All done":"✋","No":"🚫","Cat":"🐱","Sun":"☀️","Song":"🎵","Dance":"💃","Fast":"🐇","Slow":"🐢","Loud":"📢","Quiet":"🤫","Scared":"😨","My favorite":"⭐","One more time":"🔁","Watch with me":"👀","Juice":"🧃","Milk":"🥛","Fries":"🍟","School":"🏫","Teacher":"🧑‍🏫"]
        return signs[w] ?? signs[w.capitalized] ?? "💬"
    }
    func speak(_ word:String){
        player.pause()
        if library.data.enabled,let id=scene?.id{library.data.learning.chose(id,word:word);library.save()}
        speaker.stopSpeaking(at:.immediate)
        let utterance=AVSpeechUtterance(string:word)
        utterance.voice=AVSpeechSynthesisVoice(language:"en-US")
        utterance.rate=0.43
        speaker.speak(utterance)
    }
    var body:some View{
        VStack(spacing:10){
            HStack{
                Button("My videos",systemImage:"square.grid.2x2"){dismiss()}
                Spacer()
                Text(clip?.label.isEmpty == false ? clip!.label : movie.title).lineLimit(1)
                Spacer()
                Button("Done"){dismiss()}
            }.buttonStyle(.bordered).controlSize(.large)
            Screen(player:player).clipShape(RoundedRectangle(cornerRadius:20)).frame(minHeight:130)
            if !error.isEmpty{Text(error).foregroundStyle(.red)}
            if movie.demo {
                let w=movie.path.uppercased()
                let index=time<2.1 || time>=8.75 ? -1 : time<6 ? 0 : time<7.24 ? 1 : 2
                HStack{ForEach(Array(w.enumerated()),id:\.offset){i,c in
                    Text(String(c)).font(.largeTitle.bold()).frame(width:68,height:54).background(index==i || index == -1 ? Color.yellow : .white,in:RoundedRectangle(cornerRadius:14)).foregroundStyle(.black)
                }}
            }
            HStack{
                Text(videoClock(time)).monospacedDigit()
                Slider(value:$time,in:0...max(duration,0.01),onEditingChanged:{down in
                    if down{dragging=true;resumeAfterDrag=player.rate>0;dragFrom=player.currentTime().seconds;pending=nil;player.pause()}
                    else{dragging=false;seek(time,user:true,play:resumeAfterDrag,from:dragFrom)}
                }).accessibilityLabel("Video position")
                Text(videoClock(duration)).monospacedDigit()
            }.disabled(duration<=0)
            ViewThatFits(in:.horizontal){
                HStack{controls}
                LazyVGrid(columns:[GridItem(.flexible()),GridItem(.flexible())]){controls}
            }.buttonStyle(.borderedProminent).controlSize(.large).disabled(duration<=0)
            ScrollView{
                LazyVGrid(columns:[GridItem(.adaptive(minimum:145))],spacing:10){
                    ForEach(words,id:\.self){word in Button{ speak(word) }label:{ Text(symbol(word)+" "+word).frame(maxWidth:.infinity,minHeight:48) }.buttonStyle(.bordered).accessibilityLabel(word)}
                    Button(expanded ? "Fewer words":"More words"){expanded.toggle()}.buttonStyle(.bordered)
                }
            }.frame(height:expanded ? 209:156)
        }.padding().font(.title3.bold())
        .task {
            loop=clip != nil
            guard let u=movie.url else{error="Video unavailable";return}
            let asset=AVURLAsset(url:u)
            do{
                let length=try await asset.load(.duration).seconds
                guard !Task.isCancelled,length.isFinite,length>beginning else{error="Choose a video with a fixed length.";return}
                player.replaceCurrentItem(with:AVPlayerItem(asset:asset))
                duration=length;seek(beginning,user:false,play:true)
            }catch{self.error="Unable to load this video."}
        }
        .onReceive(tick){_ in refresh()}
        .onChange(of:phase){_,state in if state != .active{player.pause();speaker.stopSpeaking(at:.immediate)}}
        .onDisappear{serial+=1;player.pause();player.replaceCurrentItem(with:nil);speaker.stopSpeaking(at:.immediate)}
    }
    @ViewBuilder var controls:some View{
        Button(running ? "Pause":"Play",systemImage:running ? "pause.fill":"play.fill"){
            speaker.stopSpeaking(at:.immediate)
            if running{player.pause()}else if time>=duration-0.06{seek(beginning,user:true,play:true)}else{player.play()}
        }
        Button("5s",systemImage:"gobackward.5"){seek(time-5,user:true,play:true)}
        Button("Again",systemImage:"arrow.counterclockwise"){seek(beginning,user:true,play:true)}
        Button(loop ? "Loop on":"Loop off",systemImage:"repeat"){
            loop.toggle();if loop{seek(beginning,user:false,play:true)}
        }.tint(loop ? .green:.blue)
    }
}
