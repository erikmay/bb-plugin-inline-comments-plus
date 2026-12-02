# Inline Comments Plus for bb

Select text in a BB agent reply and press `c` or choose **Cite**. Type an optional comment next to the selected passage, then send the quote and comment with your next message.

Inline Comments Plus is a fork of [Inline Comments](https://github.com/qwadrox/bb-plugin-inline-comments) by Boros Máté (qwadrox). The comment card, transcript highlights, composer pills, voice input, phone sheet and storage are his work. This fork adds the **Cite** action and its `c` shortcut alongside BB’s **Add to chat**, jumping back from a sent comment to the passage it quotes, and the BB 0.51 upgrade.

## Install

```sh
bb plugin install git:https://github.com/erikmay/bb-plugin-inline-comments-plus.git@v0.2.0
```

Requires BB 0.51 or later with Plugin SDK 0.6.216 or later.

The plugin ID is `inline-comments-plus`. Install it instead of the original Inline Comments (ID `inline-comments`), not next to it: both would mark up the same replies.

### Moving from `inline-comments`

Up to v0.1.4 this fork used the original’s ID, `inline-comments`. BB treats the new ID as a different plugin, so uninstall the old one and install this one:

```sh
bb plugin uninstall inline-comments
bb plugin install git:https://github.com/erikmay/bb-plugin-inline-comments-plus.git@v0.2.0
```

Comments are stored per plugin, so the old plugin’s comments do not carry over. Send or remove any comment pills still in your drafts before you switch; afterwards those pills no longer resolve, and pills in messages you already sent no longer show their comment on hover.

## How it works

- Select text in an agent reply and press `c` or choose **Cite**. **Cite** appears in the selection menu of agent replies when the thread’s composer is open. The comment field opens next to the selection and takes focus. Type or dictate an optional comment and press Enter to add it to your draft.
- On a phone the card opens as a sheet above the keyboard, repeats the quoted passage, and Return adds a line: tap **Add** to save.
- The passage appears as a pill in the composer and stays highlighted in the transcript. Add as many as you like.
- Click a highlighted passage, or its pill in the composer, to edit or delete the comment.
- Write your overall feedback in the composer as usual. When you send, every pill goes with the message, and the agent receives each quoted passage with its comment.
- After sending, hover a pill in your message to read its comment, or click it to jump back to the passage it quotes, even in a long thread.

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
