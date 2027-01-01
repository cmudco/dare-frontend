---
title: Wallets and cost tracking
summary: Review your selected wallet, credit and transaction history.
icon: Wallet
group: manage
order: 8
---

# Wallets and cost tracking

### Read the allowance and usage

The **DARE Wallet** records allocated usage credit. Your deployment administrator sets the allowance and access policy. A displayed balance alone does not establish whether your deployment charges users.

1. Open the wallet control in the header and check the selected wallet.
2. Open [**Cost Tracking**](/billing/) and inspect the transaction history.
3. After one small conversation, find its usage entry. Review the model, input/output tokens and recorded amount.
4. Compare the amount with the balance change. Check for other transactions if the difference includes more than that one request.

On narrow screens, each transaction groups its model, token counts and cost. Use the filters above the list to switch between payment sources.

### Understand tokens and rates

Input tokens can include the selected prompt, current question, included history and document context. Output tokens are the model's generated response. Follow-up questions can send earlier context again; they are not priced only on the new sentence you typed.

DARE uses the selected model's configured input and output rates to calculate a token-based amount:

```text
amount = (input tokens × input rate per million
        + output tokens × output rate per million) / 1,000,000
```

Where cached-input pricing is configured and reported, that part of the input can use a separate rate. Tool or service calls can also add usage. Check the transaction rather than inferring the amount from response length alone.

For a locally hosted model, a configured token rate is an accounting rate. It does not automatically measure electricity, GPU time or the full operating cost. A zero recorded amount does not establish that hosting the model costs nothing.

### See how a reply's input adds up

Some replies take several steps: the AI reads instructions, makes a page or searches your sources, then writes the answer. Every step sends the whole conversation again, files included, so the input total of such a reply is larger than your chat.

Choose the info icon under a reply and look for **Input Tokens, Step by Step**. Each line is one step, with its tokens. The strong part of the bar was read anew; the pale part came from the cache, at a lower price.

### Pay less for repeated input: caching

Every question sends the chat again: your prompt, the files read in full, earlier messages, then the new question. When a prompt starts exactly like the one before it, the provider reuses that part from its **cache** and charges less for it, usually a tenth of the price or less. DARE uses this automatically. A small database icon next to a reply's cost means part of its input was cached; point at the cost to see how much.

What keeps the cache working:

- **Ask your questions close together.** Providers drop the cache after a few minutes without use.
- **Choose your files first, then ask.** Adding, removing or switching a file that is read in full charges the whole prompt at full price once. The next question is cached again.
- **Turn features on before a long document.** Switching web search or **Let DARE decide** on or off changes the start of the prompt, so the next question is charged at full price once.
- **Stay on one model.** Each model has its own cache.
- **Keep the prompt and earlier messages as they are.** Once a chat is longer than its **History Limit**, the oldest messages leave a few at a time. The question right after that reuses less, and the ones that follow are cached again.

Very short chats are not cached.

### Use fewer tokens

| If you                                                      | Then                                                                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Have one or two questions about long documents              | Set them to **Searched**. DARE sends only the passages that match, not the whole document.                          |
| Have many questions about the same documents in one sitting | **Read in full (full context)** costs much less per question after the first one, because the documents are cached. |
| Start a new topic                                           | Start a new chat. Earlier messages are sent again with every question.                                              |
| Have a simple task                                          | Pick a cheaper model, or lower **Effort**. Thinking counts as output, which costs the most.                         |
| Use a panel or council                                      | Expect to pay for every model, plus the reviews and the chairman. A single model is enough for most questions.      |
| Work with a very large spreadsheet                          | The code sandbox can cost less than reading it in full. For a small file it costs more.                             |

The ring next to the send button shows how full the last prompt was. Ask DARE can tell you which model you spend the most on and how much of your input was cached. When a chat keeps sending long documents in full, it offers **Switch to search**.

### See your environmental impact

Open the [Dashboard](/dashboard) and choose **Environmental Impact**. It estimates the energy, carbon and water behind your AI replies, in total and per model, for the period you pick. These are estimates from published model data, not meter readings, and replies from models without data are left out.

### Handle insufficient credit

An allowance is not unlimited access. An insufficient-balance error can prevent a request. Every running answer sets some credit aside until it is charged, so a second one may have to wait when your balance is low. Voice input, recordings and the sound of a video cost credit by their length. Send your deployment administrator the model name, time and error when requesting more credit.

Personal provider keys and external-wallet options have separate billing behavior. If you select your own provider credentials, that provider's usage charges can apply outside the DARE Wallet.
