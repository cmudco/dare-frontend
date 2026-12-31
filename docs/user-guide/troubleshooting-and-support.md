---
title: Troubleshooting and support
summary: Resolve model, credit, document and workflow problems.
icon: LifeBuoy
group: manage
order: 10
---

# Troubleshooting and support

### When a chat reply fails

When a reply fails or is cut short, a pop-up says so. Choose **See why** on it, or open Ask DARE in that chat and ask **Why did my last reply fail?** It reads the last error and suggests a fix, such as a higher **Max Tokens** for a reply that was cut short. When DARE refuses to send a message, the alert has an **Ask DARE** button that does the same.

| What it says                                            | What it means                                                         | What to do                                                                                                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Insufficient wallet balance, or Out of credits          | The selected wallet can't pay for this model.                         | Pick a cheaper model in the message box, or another wallet at the top of the page. Otherwise add funds, or ask your administrator for more credit. |
| Allowance used up, or a spend limit was reached         | You used your share of a group's budget.                              | Wait until it refills, or ask the group's owner to raise it. Adding your own funds does not change it.                                             |
| Model not available, or the provider is not set up      | Your deployment has no key for this model's provider.                 | Pick a model from another provider, or ask your administrator to add the key.                                                                      |
| Too long for this model                                 | The files and messages don't fit in the model's context window.       | Switch files to **Searched**, start a new chat, or pick a model with a larger window.                                                              |
| High traffic, overloaded, or services are unavailable   | The provider is busy. Nothing is wrong with your chat.                | Wait a minute and choose **Regenerate AI response**, or pick another model.                                                                        |
| Rate limit, too many requests, or quota                 | Too many requests reached the provider in a short time.               | Wait a minute and try again, or pick another model. If it keeps happening, tell your administrator.                                                |
| Invalid or incorrect API key, or not authorized         | The key for this provider was refused.                                | If you added your own key, check it under **Settings → Chat**. Otherwise tell your administrator.                                                  |
| Unsupported parameter, or not supported with this model | DARE sent the model a setting it does not accept.                     | Pick another model. Send your administrator the message, since only they can correct it.                                                           |
| The model stopped responding                            | The provider went quiet before it finished.                           | Choose **Regenerate AI response**. If it happens again, use another model or ask for a shorter answer.                                             |
| The model ended without writing anything                | It returned an empty reply, often after using its whole output limit. | Raise **Max Tokens** in the chat's settings, lower **Effort**, or rephrase the question.                                                           |
| The response ran out of output tokens                   | The reply hit the output limit.                                       | Raise **Max Tokens**, or ask the model to continue.                                                                                                |
| The server lost this reply                              | DARE restarted or lost its connection. Your question is saved.        | Choose **Regenerate AI response**.                                                                                                                 |

If the same error returns after these steps, choose **Report it** below Ask DARE's answer, or send your administrator the message, the model and the time.

### Other problems

| What happened                                    | What to check first                                                                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| No model is available                            | Check the selected wallet and model list. Ask your deployment administrator to confirm model access.                           |
| The selected model does not reply                | Keep the error, model name and time. Your deployment administrator can check the model connection.                             |
| Insufficient credit                              | Review the wallet and [Cost Tracking](/billing/), then request help from your deployment administrator.                        |
| A follow-up loses earlier details                | Review **History Limit**, selected references and document selections.                                                         |
| A document is missing from the selector          | Check upload and processing status in [Sources](/files).                                                                       |
| Sources or the file selector is missing          | Your deployment administrator may have turned off document search. Scanned-page recognition can also be turned off separately. |
| Files are too long for the model                 | Pick a model with a larger context window, or switch the files to **Searched** in the source picker.                           |
| The chat says it is offline                      | Wait for it to reconnect. Your unsent message stays in the box, and a running reply continues.                                 |
| A reply nearly fills the context window          | Start a new conversation or pick a model with a larger window. The ring next to the send button shows the usage.               |
| The answer misses a document detail              | Check whether it is **Searched** or **Read in full (full context)**, the retrieved passages and the original document.         |
| A visual, page or file did not work              | Choose **Try again** on it. More in [Visuals, pages, slides and documents](/help/user-guide/visuals-and-files).                |
| A quotation or number is wrong                   | Verify it in the original document. Do not accept a fabricated citation as confirmation.                                       |
| A saved prompt appears to have no effect         | Check the selected prompt and version in **Select Prompt**.                                                                    |
| An agent changes the model or files unexpectedly | Review the template's settings and the selections it applied.                                                                  |
| A workflow's second step has no context          | Check connections, the first result and **Pass Previous Step Context**.                                                        |
| A sidebar entry is absent                        | Ask your deployment administrator whether that feature is enabled and permitted for your account.                              |

For help, open [**Help**](/help) or contact your deployment administrator. Include the page, action, model if relevant, time, exact error and whether the problem repeats. A screenshot can help; hide passwords, provider keys, invitation codes and verification/reset links.

For connection or signup problems, contact your deployment administrator. Password recovery starts from [Forgot Password?](/forgot-password).
