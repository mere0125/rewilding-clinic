# Human Rewilding Clinic

A fictional New York neighborhood and a three-day visit by Mere Cui. Begin on the street, follow the three booking notices in Room 001, and open the Clinic’s care timeline. Compare **Sun** with **Overcast** on Day 2 at 15:00. The same thermal model updates the garment routing, the scene and the handover record. Living Environments shows the maintained air system beside the same dormancy ward during her stay. After waking, Lin has her first meal before returning home.

Open this folder through a static server. From the folder, run `python3 -m http.server 4188 --bind 127.0.0.1` and open `http://127.0.0.1:4188/`. No package installation or API keys are needed for the complete local edition. `npm test` checks the thermal decision model.

The temperature and heat series are simulated. The routing compares the next half-hour heat budget with both, either, or neither of the garment's two circuit loads. The care record reports the resulting changes. Human dormancy and the living care exchange are speculative.

**Save still** exports the scene from the current viewpoint without the interface. The fixed presentation cameras in `frames.js` can be opened with `?frame=cover`, `?frame=street`, or any other named frame. Add `&clean=1` to show just the render.

Three.js r171 and OrbitControls are distributed under the MIT license in the vendor folder. Material credits are in `room-assets/README.md` and `neighborhood-assets/README.md`.

## Living Environments

Open `#living` or `?frame=living` for the new third-department section. `?frame=filter`, `?frame=airflow`, `?frame=bypass`, and `?frame=ward` provide fixed cameras. The earlier `nursery` and `rootroom` frame names are retained as compatibility aliases; they no longer show a separate nursery visit.

**Filter in use** and **Service bypass** change the proposed return-air path. Fresh-air supply remains independent in both states. The inlet/outlet figures are a numerical research reference only: Torpy et al. (2018), DOI https://doi.org/10.1007/s11869-017-0518-4, reported mean 56.6% single-pass MEK removal for the complete tested system. A normalized inlet of 100 therefore gives 43.4 (about 43) in that reference; the bypass illustration remains 100. These are not Clinic measurements, root-only performance, a room concentration model, a general VOC claim or medical evidence.

`air-reference.js` holds this bounded reference separately from the unchanged garment heat model in `model.js`. The two circuits are not coupled computationally.
