---
title: Conversations and models
summary: Start a conversation, choose a model and continue the discussion.
icon: MessageSquare
group: start
order: 3
---

# Conversations and models

### Choose a model and compare results

1. Open [**Conversations**](/conversation) and start a conversation.
2. Select a model from the model control.
3. Send a question whose answer you can check. Use the workshop calculation in [Your first conversation](/help/user-guide/your-first-conversation) if you need an example.
4. For a comparison, start another conversation, choose the second model and send the same question with the same prompt and document selections.
5. Record the two model names and compare the answers, source support and token usage.

Changing the model in an existing conversation retains its earlier discussion. Use separate conversations when you want to compare models from the same starting point. The model list reflects access and configuration; a listed model can still fail if its serving endpoint is unavailable.

### Clone, rename and revisit a conversation

1. In the conversation list, open the three-dot **Conversation actions** menu for a conversation you own.
2. Choose **Clone** to open a separate copy. Review the copied messages, model, prompt and documents before continuing.
3. Use **Rename** to distinguish the copies, such as `Workshop — full text` and `Workshop — retrieved passages`. Press **Enter** to save the name.
4. Send a follow-up in each copy and compare the results. Changes in one copy do not continue the other conversation.

Use **Favorite** in the same menu to mark a conversation you want to find again. **Delete conversation** opens a confirmation; check the selected conversation before confirming it.

The response controls also offer **Regenerate AI response**. It makes another model request and can add usage. Clone first when you want to keep separate comparison paths.

### Edit your last message

1. Point at your latest message and choose **Edit message**. The text opens in the message box under **Editing message**.
2. Change the text and send it. The new text replaces your message, and DARE answers it again in place of the earlier reply, using the model and settings currently selected.
3. Choose **Original** on either message to read the first version, and choose the button again to return. What an earlier answer had made, such as a visual, is on a card below it.

Editing makes another model request and can add usage. Only your latest message can be edited, and only after its reply has finished. To change an earlier one, clone the conversation or send a new message. A message you were typing comes back once you send or cancel the edit.

### Adjust response settings

Open the gear icon in the conversation toolbar to view **Configuration**.

| Control           | What it changes                                                                                                                                                                              | What to check                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Temperature**   | Variation in generated responses. The control is hidden for models that do not support it.                                                                                                   | Keep it unchanged while comparing prompts. A lower value does not guarantee a correct answer. |
| **Max Tokens**    | The configured output-token limit for a response. While **Visuals and files** is on, a reply may use up to 16,000 tokens even if you set less, or the model's own limit where that is lower. | If a response ends early, check this limit and any error before repeating the request.        |
| **History Limit** | The number of previous messages included in context. In a long chat up to half as many again can stay, because the oldest leave a few at a time.                                             | If a follow-up loses earlier details, check the limit and the context available to the model. |
| **Effort**        | How long the model reasons before answering, from **Faster** to **Smarter**. It appears only for models that support it, with the levels that model offers.                                  | Higher effort can take longer and use more tokens. Keep it unchanged while comparing prompts. |

A token is a piece of text, not a fixed number of words. Prompts, included history, document text and generated responses can all contribute to token usage. Model context limits still apply when you select more history or documents. The History Limit setting does not delete older messages from the saved conversation.

Tool settings such as Web Search appear only when supported and enabled. Asking a model to search in a message does not enable a disabled tool. For **Visuals and files**, see [Visuals, pages, slides and documents](/help/user-guide/visuals-and-files).

### Choose how much the AI does on its own

The mode icon, left of the model in the conversation toolbar, shows the chat's current mode: a hand for **Manual**, a shield for **Augmented** and two arrows for **Automated**. Point at it to read the name, or open it to switch:

| Mode          | What the AI does                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Manual**    | Does one action per reply, then stops so you can decide what is next. It asks before it uses Web Search, Web Fetch or the Code sandbox. A web search, a code run, a visual or file it makes, or one use of a connected service each count as an action. Preparing for it, such as looking up which tool to use, usually does not. One web search may look up several things. |
| **Augmented** | Works through the task and asks before it uses a connected service.                                                                                                                                                                                                                                                                                                          |
| **Automated** | Carries the task through without asking. It uses only the tools you turned on.                                                                                                                                                                                                                                                                                               |

**Why use Manual?** You see what each step found before the next one runs, so you can check it, add what the AI is missing or change direction. Skip a web search and you also see what the model knows on its own. For a routine task you trust, Augmented or Automated gets there in one go.

**Take the next step in Manual.** When there is more to do, a card under the reply names the next step. Choose **Run this step** to go on, **Change it** to rewrite the step in the message box first, or **Finish here** to close the card. You can also just type your own message.

**Web and code in Manual.** Web Search, Web Fetch and the Code sandbox ask first. A card shows what the AI wants to look up, open or run. **Approve** allows it for this reply, which then carries on. **Skip** makes the AI go on without it. **Always approve in this chat** switches the tool on for the chat. You can also switch these tools on or off yourself in the chat settings (the gear icon). A panel or council cannot stop to ask, so there they stay off until you switch them on. An agent or a project does not switch them on in Manual, and when you leave Manual the chat goes back to its own tool settings.

In Manual and Augmented, a card shows the exact content before it is sent. Choose **Approve**, **Skip**, or **Always approve in this chat** to stop being asked about that tool here. Choose **Edit** to change what is sent, then **Save changes** and approve. When the AI wants to do several things at once, one card lists them all: clear the box beside any you don't want, then approve the rest together. You can reload or leave the chat while a card waits; it expires after 30 minutes, and **Stop generating** cancels it.

**Carry on after a long task.** A single reply can use its tools about five times in a row. If the task needs more, the reply stops and a card shows what is still to do. Choose **Carry on** to continue.

You can switch while a reply is running, and the new mode applies from the next step. A chat where you pick a mode keeps it when you change your default; **Use my default** clears it. The same menu lists the tools you always approve, so you can remove one.

In every mode, a panel or council skips steps that could change something in a connected service, because each model would repeat them. It also skips tools that the service does not mark as read-only. Use a single model for those. Once Web Search, Web Fetch or the Code sandbox is on, it runs without asking, because the model's provider runs it.

### Watch the context window

The ring next to the send button shows how much of the model's context window the last reply used. Open it to see the prompt and reply tokens, the space left, and token totals for the last reply and the whole conversation.

When you add or remove files, the ring previews the change for your next message. It turns red once a reply uses 80% of the window. When that happens, start a new conversation or pick a model with a larger window before adding more history or documents.

### Stop a reply or recover from a dropped connection

Choose **Stop generating** to end a reply early, including while the model is still thinking. The text written so far stays in the conversation; thinking done before the stop is still billed. The button stays available while you type your next message, and it shows a spinner until the reply stops. If the stop can't be applied, a message says why.

If the connection drops, the message box says the chat is offline and reconnects on its own. A message you were typing stays in the box, and a reply that was running continues once the connection is back.

### Ask several models at once

Where your deployment enables it, the model picker offers **Panel** and **Council** alongside **Single**:

- **Panel**: several models answer at once, and a chairman model combines their answers.
- **Council**: the panel answers, the models review each other's drafts, then the chairman decides.

Choose at least two models. Each model makes its own request, so a panel or council costs more than a single model. Open the panel above the combined answer to read each model's draft. A conversation reopens on the line-up of its last answer, so you can leave it and come back without picking the models again.

### Reference another conversation

1. Open the speech-bubble context control in the conversation toolbar. Its panel is titled **Conversation Context**.
2. Choose **Reference Conversations**, search for the conversation and select it.
3. Open the gear inside that panel to review **History Limit per Conversation**.
4. Close the panel and ask a question that names the discussion you want to use.

This adds selected conversation history to the context. It does not merge the conversations or include every message regardless of the history setting. Clear a reference when you no longer need it. **Conversation Summaries** is a separate tab for selecting saved summaries.

### Export a conversation

Open the conversation and choose **Export**. The control downloads the conversation as a PDF. Open the downloaded file and check it before sharing it.

Next: [Make a visual, a page or a file](/help/user-guide/visuals-and-files), [add document context](/help/user-guide/sources-and-documents) or [select reusable instructions](/help/user-guide/reusable-prompts).
