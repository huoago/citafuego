# Photo restoration deployment contract

Local enhancement is a real browser-only contrast/noise/sharpness algorithm, not an AI model.

CodeFormer upstream: https://github.com/sczhou/CodeFormer
License: https://github.com/sczhou/CodeFormer/blob/master/LICENSE
Do not enable commercial deployment without documented authorization from the rights holder. No GPU service has been provisioned or charged.

Server-only environment variables, set only after authorization:
- CODEFORMER_COMMERCIAL_AUTHORIZED=true
- CODEFORMER_ENDPOINT: HTTPS URL of the authorized inference service; POST multipart image (JPEG) and fidelity (0–1), return image/jpeg, image/png or image/webp.
- CODEFORMER_TOKEN: secret bearer credential.
- A verified pilot account must have the server-managed app_metadata.codeformer_pilot=true flag. Do not allow user-editable metadata to grant this flag.

The endpoint must enforce durable per-account rate limits and cost limits before public release, and disclose retention/deletion policies. The application caps input/output and times out requests. No client can specify a provider URL. The inference implementation and real model outputs must be validated before enabling the service; this integration does not include model weights or a running inference server.
