# CitaFuego Restore

Public entry: /tools/restaurar-fotos. The default engine is original deterministic image processing, not a learned face restoration model. The optional neural mode uses a separately trained 8-input, 12-hidden-unit residual denoiser trained on 100,000 synthetic image patches. Training code and weights are included. On 20,000 held-out synthetic noisy patches, RMSE fell from 14.7023 to 8.8047; clean-patch MAE was 3.1237. These are patch metrics, not human-face benchmarks. No CodeFormer code or weights, inference API, cloud GPU or paid service is used by the public workflow.

Pipeline: decode and cap input to 4 MP; detect narrow high-contrast marks via agreement of opposing samples and perpendicular continuity; interpolate confirmed candidates; conservative edge-aware smoothing; bounded local detail and tonal correction; optional monochrome conversion; optional high-quality interpolated enlargement capped at 8 MP. Portrait mode disables automatic mark removal to preserve existing features. Source files are not modified. Worker cancellation terminates computation; the image is not uploaded.

Validation: synthetic reference fixtures measure MAE against known clean pixels, verify a step edge is not flagged, and preserve alpha and input arrays. The browser test exercises actual worker output, narrow scratch suppression, comparison, 2x export, download and zero photo-upload requests.

Limitations: no face detector, neural identity recovery, hallucinated detail, broad missing-area completion, or learned super-resolution. Fine real features may be misclassified; severe damage needs manual retouching or a separately trained model. Synthetic fixture results do not establish real-world portrait quality. A future neural face-reconstruction engine needs consented or appropriately licensed training data, reproducible training, held-out identity and fidelity evaluation, model weights and deployment benchmarks.

The older CodeFormer server adapter remains disabled unless separately licensed and provisioned; it is not used by this public tool.
