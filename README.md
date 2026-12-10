# Gallery

115-1 Programming for Data Science — redesigned project gallery, using React, Material UI and Vite.

## Local development

```sh
npm install
npm run dev
npm run build
```

Select A–E or open `?group=A` through `?group=E` to link to a specific group.

For the design preview, open `?group=A&demo=1` to see six fictional example cards. Select a card to open its independent reading view; use Previous/Next or Back to gallery to navigate. Demo data is never shown without the explicit `demo=1` parameter.

## Data flow (planned)

Each group receives a separate Google Form copied from the agreed submission template. The form's full responses and AI chat links remain teacher-only. An Apps Script read-only public endpoint supplies the corresponding gallery's public fields. Configure these in `src/config.js` after deploying the endpoints. The gallery refreshes on page load, manual refresh and once per minute while open.

Response contract: a JSON array of `{ id, title, summary, videoUrl, folderUrl }` objects. `id` is an opaque public identifier, not a student ID. URLs must be HTTPS YouTube share links (`youtu.be`) and Google Drive folder links. New and edited submissions must map to the same opaque record, not duplicate cards. The public endpoint must omit names, school IDs, email addresses, AI chat links and honor code declarations. Filtering in the browser does not protect sensitive data sent by the endpoint.

No real student records or credentials are bundled. Without configured endpoints, the gallery shows a clear unconnected state. Peer assessment is intentionally out of scope for this prototype. The repository is not deployed yet.
