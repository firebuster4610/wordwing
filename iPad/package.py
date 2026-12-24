from pathlib import Path
import shutil,zipfile
root=Path(__file__).resolve().parent
pkg=root/'Wordwing.swiftpm'
board=pkg/'Board'
if board.exists():shutil.rmtree(board)
shutil.copytree(root.parent/'site/app',board)
path=board/'index.html'
path.write_text('\n'.join(l for l in path.read_text().splitlines() if '../manifest.webmanifest' not in l and '../install.js' not in l).replace('Checking offline availability…','Bundled for offline use').replace('href="../"','href="https://github.com/firebuster4610/wordwing"'))
with zipfile.ZipFile(root/'Wordwing-iPad.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in pkg.rglob('*'):
  if f.is_file() and not any(v.startswith('.') for v in f.relative_to(pkg).parts):z.write(f,f.relative_to(root))
