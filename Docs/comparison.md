# How to read the comparison

The dashed pink line is a separate reference cycle. The solid line and moving dot belong to the selected recording. Drag the view to rotate them together. Choose **Relative** to see an overlay. The reference stays still because the two cycles have different start events. Use **Find my closest cycle** to jump to a recorded speed close to your selected reference. A gap over 0.10 m/s triggers a warning. This is a display rule, not a physiological cutoff.

## Where the 3D data came from

R. Fukuchi, C. Fukuchi and M. Duarte, [A public data set of running biomechanics and the effects of running speed on lower extremity kinematics and kinetics, version 5](https://doi.org/10.6084/m9.figshare.4543435.v5), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [methods](https://doi.org/10.7717/peerj.3298).

The dataset lists RBDS004, RBDS006 and RBDS010 as Elite with 42 km among their race distances. The treadmill trials use 2.5, 3.5 and 4.5 m/s. No athlete identities are inferred. These trials do not record a full marathon.

- Source metadata file [RBDSinfo.txt](https://ndownloader.figshare.com/files/39452932). The source marker file number and zero-based start and end frames for each selection are stored in `Web/reference.json`.
- The extraction tool locates forward maxima of the right upper heel marker at 150 Hz, rejects implausible lengths and missing frames, and removes each cycle’s end-to-end displacement linearly. It picks an actual cycle close to the median in duration and spatial ranges. The raw X, Z, Y coordinates in mm become forward, lateral and vertical coordinates in cm. These transformations are modifications by Footpath Link.
- The forefoot position is the midpoint of MT1 and MT5. The shoe proxy is 40% upper heel and 60% forefoot. It is a convenient virtual point. The dataset did not measure the location of the user’s pod. The reference cadence assumes two steps per recorded same-foot cycle.
- Overlay translation matches fore–aft and lateral midranges and the lowest vertical point. There is no rotation fitting, amplitude scaling, time warping or correction for leg length. The lateral direction of the reconstructed pod axes is uncertain. A lower trace alone says nothing about overstriding, pronation or the metabolic cost of a stride.

## Named athletes and importing a cycle

The optional race table uses sampled speeds, step lengths and step rates from the [World Athletics London 2017 men’s marathon biomechanics report](https://worldathletics.org/download/download?filename=812995dd-fe48-4b3a-9879-8144972900b3.pdf&urlslug=Men%27s+marathon+-+2017+IAAF+World+Championships+Biomechanical+report), Tables 5 and 6. The app converts Hz to steps per minute. These measurements describe the filmed sections of laps 3 and 4. A step length is the distance of one step, not the distance between two successive landings of the same foot. The app never converts the table into invented XYZ samples.

To use a trace you have permission to compare, choose **Sources & athlete CSV**. Enter the athlete name and provenance, the running speed in m/s and a single relative cycle. The CSV header must be `x_m,y_m,z_m`, with 20–2,000 samples in metres, ordered forward, lateral, vertical. The start and end must be within 15 cm. You can export one from another Footpath Link report in Relative view. Source labels are supplied by the user. The imported reference stays in that window and is excluded from saved reports and AI prompts.

## Interpreting the effort comparison

The same-speed table splits your own eligible samples into earlier and later halves by time. It uses the same filters and medians as the AI preview. The halves may span separate bouts. A selected reference does not enter the AI prompt. Only the runner’s own aggregate comparisons and fixed instructions are used. Local summaries need no account.

Foot height is distinct from body oscillation. A lower power estimate or closer match to a reference cannot establish better oxygen economy. Recheck a single comfortable cue under the same conditions and note perceived effort. A [systematic review of running economy](https://pubmed.ncbi.nlm.nih.gov/38446400/) describes group associations. [Gait retraining research](https://pubmed.ncbi.nlm.nih.gov/35128941/) distinguishes mechanical changes from improvements in performance. [Anthropometry research](https://pubmed.ncbi.nlm.nih.gov/41982191/) describes the roles of speed, segment proportions and foot–shoe mass.

## Reproduction

The app includes the nine reference cycles and needs no download. To reproduce them, install NumPy and SciPy, save [the versioned metadata](https://api.figshare.com/v2/articles/4543435/versions/5) as `f.json` and file 39452932 as `info.txt` in a new folder. Place the nine corresponding `RBDS###runT##markers.txt` files in its `raw` subfolder. Run `python3 Tools/reference.py /path/to/folder`. The tool checks the source file digests from metadata. Run `node Tests/compare.cjs` to check the output.
