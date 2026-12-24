import Foundation
let a=UUID(), b=UUID()
var model=Learning()
precondition(model.rewind(a,from:1,to:5)==nil)
precondition(model.rewind(a,from:2,to:1)==nil)
let id=model.rewind(a,from:24,to:10)!
_ = model.rewind(b,from:24,to:10)
_ = model.rewind(a,from:24,to:11)
precondition(!model.scenes.contains(where:{$0.favorite}))
_ = model.rewind(a,from:100,to:9)
precondition(model.scenes.filter{$0.favorite}.count==1 && model.scenes[0].end<=55)
model.chose(id,word:"Dance")
model.chose(id,word:"Dance")
precondition(model.scenes[0].suggestions.contains("Dance"))
let data=try JSONEncoder().encode(model)
model=try JSONDecoder().decode(Learning.self,from:data)
model.scenes[0].blocked=true
precondition(model.rewind(a,from:24,to:11)==nil)
print("Passed rewind, threshold, isolation, language, persistence and hiding")
var more=Learning()
for _ in 0..<3 {_ = more.rewind(a,from:14,to:6)}
let base=more.scenes[0].suggestions
precondition(base.count==9)
for _ in 0..<3 {_ = more.rewind(a,from:14,to:6)}
precondition(more.scenes[0].suggestions.count==10 && more.scenes[0].suggestions.prefix(8)==base.prefix(8))
_ = more.rewind(a,from:27,to:19)
precondition(more.scenes.count==2)
