# Inline Comments for bb

Select text in a BB agent reply and press `c` or choose **Cite**. Type an optional comment next to the selected passage, then send the quote and comment with your next message.

This fork builds on [Inline Comments by Boros Máté](https://github.com/qwadrox/bb-plugin-inline-comments). It adds the **Cite** action and keyboard shortcut alongside BB’s **Add to chat**.

## Install

```sh
bb plugin install git:https://github.com/erikmay/bb-plugin-inline-comments.git@v0.1.4
```

Requires BB 0.46 or later with Plugin SDK 0.6.37 or later. The fork uses the same plugin ID as the original, `inline-comments`.

## How it works

- Select text in an agent reply and press `c` or choose **Cite**. The comment field opens next to the selection and takes focus. Type or dictate an optional comment and press Enter to add it to your draft.
- On a phone the card opens as a sheet above the keyboard, repeats the quoted passage, and Return adds a line: tap **Add** to save.
- The passage appears as a pill in the composer and stays highlighted in the transcript. Add as many as you like.
- Click a highlighted passage, or its pill in the composer, to edit or delete the comment.
- After sending, hover a pill in your message to read its comment, or click it to jump back to the passage it quotes, even in a long thread.
- Write your overall feedback in the composer as usual. When you send, every pill goes with the message, and the agent receives each quoted passage with its comment.

Deleting a pill from the composer removes that comment from the message.

## Storage

Comments are stored on your BB server. The plugin clears comments last edited over a year ago when it starts. Pending comments stay in the thread’s draft across reloads. When you send a draft, its quotes and comments go to the agent with the message.

## Development

```sh
npm install
npm run typecheck
bb plugin install .    # install from this checkout
bb plugin dev .        # rebuild and reload on every change
```

`PLUGIN_OVERVIEW.md` is the long-form description shown on the bb marketplace page.

## License

[WTFPL](LICENSE): do what you want with it.
