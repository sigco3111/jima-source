# JIMA · Credits and licenses

## The game

Copyright © 2026 itchson. The [MIT license](LICENSE) covers JIMA’s original software. Artwork, story text, character designs, music, sound recordings and film have separate terms. The included game media may be used to build and play JIMA. Contact [itchson](https://x.com/itchson) about other uses of original JIMA media. Third-party materials retain their own licenses.

The opening film, captions and score are browser playback files. The original score was created in ACE Studio. The fictional newsreader, selected sound effects and some artwork are AI-generated. OpenAI image generation was used for the title illustration.

## Character models and animation

**Keeper body.** Body proportions and surface fit adapted from [Anime BaseMesh Sculpt 01](https://sketchfab.com/3d-models/anime-basemesh-sculpt-01-2d3274ec91374f168fde152542f961bc) by [DJP3D](https://sketchfab.com/deathjoeproductions), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reshaped and retopologized for JIMA, with new head, wardrobe, skin weights and rig.

The following works were adapted for JIMA. Changes include extracting, editing, retiming and retargeting motion to the islanders’ skeletons.

* The walking gesture uses [GaHu-Video v2](https://doi.org/10.17632/gprg4s73v4.2) by Edward Guillen Pinto, Leonardo Ramirez Lopez and Carlos Ramos Linares (2020), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The free elbow correction and torso motion use [Dataset ramp walking v1](https://doi.org/10.6084/m9.figshare.29300888.v1) by Lucas Schreff, Johanna Vielemeyer, Roy Müller and Lisa Tronicke (2025), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The planted idle uses Neutral_ID from [The 100STYLE Dataset](https://zenodo.org/records/8127870) by Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The running arm motion uses [Jogging near Arakawa river, Tokyo](https://commons.wikimedia.org/wiki/File:Jogging_-_near_arakawa_river_-_tokyo_japan_-_2022_may_3.webm) by Nesnad (3 May 2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The foot swing uses [Dataset ramp walking, v1](https://doi.org/10.6084/m9.figshare.29300888.v1) by Lucas Schreff, Johanna Vielemeyer, Roy Müller and Lisa Tronicke (2025), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The crouch uses FitnessScape’s [Half Rack Workout excerpt](https://commons.wikimedia.org/wiki/File:Squat_-_exercise_demonstration_video.webm), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
* The overhead stretch uses the [shoulder press excerpt](https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm) from FitnessScape’s [Half Rack Workout](https://www.youtube.com/watch?v=0I6q9NqK9tM), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
* The short answering wave adapts the “Bye” gesture in [PopSign ASL v1.0](https://signdata.cc.gatech.edu/view/datasets/popsign_v1_0/index.html), Georgia Institute of Technology and Deaf Professional Arts Network, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The glance over the shoulder uses `Followed_ID` from [The 100STYLE Dataset](https://zenodo.org/records/8127870) by Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The festival dance uses [DeepDance, Motion capture data of improvised dance (2019), version 2.0](https://doi.org/10.5281/zenodo.7950401) by Benedikte Wallace, Kristian Nymoen, Charles P. Martin and Jim Tørresen, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The conversational gesture uses [Mr. Balbeer speaking Bangani language](https://commons.wikimedia.org/wiki/File:Mr._Balbeer_speaking_Bangani_language.webm) by Binsarhills (22 May 2021), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The inspection lift and the hand-to-forehead gesture use [VIDIMU v1.1.0](https://doi.org/10.5281/zenodo.8210563) by Mario Martínez-Zarzuela, Javier González-Alonso, Míriam Antón-Rodríguez, Francisco Javier Díaz-Pernas, Henning Müller and Cristina Simón-Martínez (2023), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
* The turn into a walk uses [A standardized dataset of full-body audio-visual stimuli of Central European women and men](https://doi.org/10.5281/zenodo.22195794) by Vít Třebický, Jitka Třebická Fialová, David Stella, R. Thora Bjornsdottir, Natálie Folbergerová, Agáta Kolingerová and Jan Havlíček, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Additional baked animation was created using [NVIDIA ARDY Core RP](https://huggingface.co/nvidia/ARDY-Core-RP-20FPS-Horizon40/tree/fe1f897459605c98d5418d036bfcfe73bc244fd8), [Kimodo](https://github.com/nv-tlabs/kimodo) and [MotionBricks](https://github.com/NVlabs/motionbricks). See the [NVIDIA Open Model Agreement](https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-agreement/) and the [motion credits in the game](src/ardy-takes.ts).

## Optional browser models

The player downloads runtime libraries and model weights separately. Their maintainers provide the applicable licenses.

| Component | Use |
| --- | --- |
| [Transformers.js](https://github.com/huggingface/transformers.js) and [ONNX Runtime](https://github.com/microsoft/onnxruntime) | Local inference |
| [SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct) | Conversation |
| [Kokoro.js](https://www.npmjs.com/package/kokoro-js) and [Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) | Speech |

## Browser engine and mesh processing

**Mesh simplification.** [Resident detail levels](src/resident-lod.ts) use the [meshoptimizer 1.1 simplifier bundled with Three.js r188](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/libs/meshopt_simplifier.module.js). JIMA removes the module export and runs the supplied JavaScript and WebAssembly in a local worker.

The following MIT terms apply to Three.js and meshoptimizer.

```text
The MIT License

Copyright © 2010-2026 three.js authors
Copyright (c) 2016-2026 Arseny Kapoulkine (meshoptimizer)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
