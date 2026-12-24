import Foundation

struct Scene: Identifiable, Codable {
    var id = UUID()
    var movie: UUID
    var start: Double
    var end: Double
    var returns = 1
    var choices = [String:Int]()
    var label = ""
    var tags = ""
    var blocked = false
    var favorite: Bool { returns >= 3 && !blocked }
    var suggestions: [String] {
        let list = tags.split(separator:",").map { $0.trimmingCharacters(in:.whitespaces) }.filter { !$0.isEmpty }
        let core = ["I like this", "Funny", "Too loud", "Help", "More", "Different", "All done", "No"]
        let common = choices.keys.filter { choices[$0, default:0] >= 2 && !core.contains($0) }.sorted { a,b in
            choices[a] == choices[b] ? a < b : choices[a,default:0] > choices[b,default:0]
        }
        var extras = [String]()
        for word in common + list + ["My favorite","Watch with me","One more time"] where !extras.contains(word) && !core.contains(word) {
            extras.append(word)
        }
        return core + Array(extras.prefix(min(3, max(list.count,1+(returns-3)/3))))
    }
}
struct Learning: Codable {
    var scenes = [Scene]()
    mutating func rewind(_ movie: UUID, from: Double, to: Double) -> UUID? {
        guard to.isFinite, from.isFinite, to >= 0, from-to >= 2 else { return nil }
        let finish = min(from,to+45)
        if let i = scenes.indices.filter({scenes[$0].movie == movie && abs(scenes[$0].start-to) <= 2}).min(by:{abs(scenes[$0].start-to)<abs(scenes[$1].start-to)}) {
            guard !scenes[i].blocked else { return nil }
            scenes[i].returns = min(10000,scenes[i].returns+1)
            if scenes[i].returns <= 3 { scenes[i].end = min(scenes[i].start+45,max(scenes[i].end,finish)) }
            return scenes[i].id
        }
        if scenes.count >= 120 {
            guard let i = scenes.firstIndex(where: { !$0.favorite && !$0.blocked }) else {return nil}
            scenes.remove(at:i)
        }
        let s = Scene(movie:movie,start:to,end:finish)
        scenes.append(s)
        return s.id
    }
    mutating func chose(_ id:UUID, word:String) {
        guard let i=scenes.firstIndex(where:{$0.id==id && !$0.blocked}) else {return}
        scenes[i].choices[word,default:0] += 1
    }
}
