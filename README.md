# Multi Dispatch

Tick several options at once in GitHub's **Run workflow** form.

GitHub's `choice` input lets you pick one option only ([actions/runner#2076](https://github.com/actions/runner/issues/2076)). Multi Dispatch has two parts:

- a **browser extension** that shows a text input as checkboxes
- an **action** that checks the selection and turns it into a list for a matrix

![GitHub's Run workflow form with checkboxes for website, app and server, two of them ticked](docs/form.png)

## Install the extension

It is not in the Chrome Web Store yet. In Chrome or another Chromium browser:

1. Download **Source code (zip)** from the [latest release](https://github.com/Daruzel/multi-dispatch/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the `extension` folder inside it.

## Use it

Start the input's description with `[multi: ...]`:

```yaml
on:
  workflow_dispatch:
    inputs:
      services:
        description: "[multi: website, app, server] What to deploy"
        type: string
        default: website
```

Then read it in a job. [`examples/deploy.yml`](examples/deploy.yml) has the full workflow.

```yaml
- id: pick
  uses: Daruzel/multi-dispatch@v1.0.0
  with:
    value: ${{ inputs.services }}
    allowed: website, app, server
```

| Output | Example |
| --- | --- |
| `json` | `["website","server"]` |
| `count` | `2` |
| `any` | `true` |

People without the extension see a normal text box and can type `website,server`. The action rejects anything that is not in `allowed`.

## Limits

- An option cannot contain a comma or `]`.
- If the default is not one of the options, the text box is left as it is.
- github.com only.
- The options are written twice, in the description and in `allowed`. Keep them the same.

## Privacy

The extension runs on github.com pages. It asks for no extra permissions, makes no network requests and stores nothing.

## Tests

```sh
npm ci
npx playwright install chromium
npm test
```

## Licence

MIT
