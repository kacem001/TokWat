# Global AI Carbon Observatory — redesigned dashboard

Static Vercel-ready website, based on the supplied observatory dashboard and notebook.
The TokWatt release data, map topology, flags, and core scenario formulas are preserved.

## Run locally
Unzip this archive and open a terminal in the extracted folder. Run:
```
python -m http.server 8000
```
Then visit http://localhost:8000. Use an up-to-date browser with WebGL enabled for the 3D scenes and globe. Do not open index.html using a file:// URL; ES modules and map fetching need an HTTP server.

## Deploy to Vercel
Upload/commit the extracted files (index.html at the project root). Choose Other/static framework, with no build command and the project root as output directory. Existing vercel.json is included. No API keys or npm install required.

## Design
- Editorial, mineral-green overview with an actual animated Three.js prompt → inference → grid model.
- Search and grid selector above the globe; direct country comparison, workload estimates and France benchmark.
- Seven scrollable data-comic chapters using illustrations embedded in the provided notebook.
- Eight-scene presentation with 25 progressive narration steps, changing 3D scenes and presenter position, autoplay, fullscreen and keyboard navigation.
- Responsive styling with local data, chart library and Three.js.

The 3D visuals are conceptual representations; emissions are scenario estimates, not actual live traffic or emissions measurements. The original notebook has not been modified.
