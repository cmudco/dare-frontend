---
title: Sources and documents
summary: Upload documents, choose processing options and use files in a conversation.
icon: Files
group: start
order: 4
---

# Sources and documents

### Upload and check a document

1. Open [**Sources**](/files) and choose **Upload File**.
2. Select a file or drop it into the upload area. For the exercises below, use PDF, Word (.docx), plain text or Markdown. PowerPoint (.pptx), Jupyter notebooks (.ipynb), JSON, CSV and Excel files are also accepted, along with images, audio and video. Older Word (.doc) and PowerPoint (.ppt) files are not supported; save them as .docx or .pptx first. The current upload limit is **100 MB per file**; empty, oversized or unsupported files are rejected.
3. Choose **Basic** for text extraction, or **Advanced** for richer document processing. Advanced processing can use a vision model for scanned pages and figures.
4. Review any model, page-limit or cost choices, then choose **Upload files**.
5. Wait for processing to finish. Check the document's status and any error before using it in a conversation.

Check the status badge beside the file name. It shows **Waiting in line** until processing starts, then the current processing stage, and disappears when processing succeeds without warnings; there is no separate **Processed** badge in the Sources list. **Failed** includes error details. A pop-up also tells you when your files are ready or need a look, and when a scan waits for your OK to be read. To try a failed file again, open its **Actions** menu and choose **Reprocess document**; if the error says a service could not be reached, wait until it is back first. A transcription badge can mean scanned pages need recognition or approval; inspect the file's actions for **Review transcription** or **Continue transcription** when offered. Review the model, page count and estimate before starting that work. Advanced processing, transcription and retries can consume credit.

Large selections upload in small batches. If some fail, the rest still upload; the dialog lists the failed files and **Retry** sends only those.

A preview opens when the file finishes processing. If the preview fails to load, choose **Try Again**. For a processing failure, check **Metadata** for details.

### Drop a file into a conversation

You can skip the upload form: drag a file onto an open conversation.

1. Drop an image, and it goes to the model with your next message, as a pasted image does.
2. Drop a document (the same types and 100 MB limit as above), and it uploads while a chip above the message box shows **Uploading…**. **Send** waits until the upload finishes.
3. When the chip reads **Read in full**, the model receives the whole document from your next message on. No processing wait applies. Choose the chip's **×** to stop sending it in this conversation; the file stays in Sources.

Dropped documents are saved to [**Sources**](/files) in a folder named after the conversation, or in **Misc files** while the conversation has no title yet. They are **Not indexed**, so a conversation can only read them in full, not search them. To search one, open its **Actions** menu in Sources and choose **Index for search**. Until then, a project set to **Embedding search** reads a not-indexed document in full instead.

### Organize and inspect your files

1. Open the file's three-dot **Actions** menu in **Sources**, then choose **Add Tags** or **Edit Tags**.
2. Choose an existing tag. To make one, enter its name in **New Tag**, choose **Create Tag**, then select it from **Add Tags**.
3. Choose **Save** and check that the label appears in the file's **Tags** column. Creating a tag alone does not attach it to the file.
4. Use **View** in the file's actions to inspect the stored content, especially after processing a table or scanned page.

To see how many tokens a file takes, choose **Tokens** in its **Actions** menu. It shows the count on Claude, OpenAI and Gemini, since each provider counts the same text differently. Older Claude models (4.5 and earlier) count up to about 25% fewer tokens than the number shown. Files are counted once, when they finish processing.

Deleting a file moves it to **Recently deleted** in the Sources menu. From there you can restore it or choose **Delete permanently**.

You can also assign tags in the upload form. Tags organize files; they do not grant another user access to them. In a conversation, the tag icon in the source picker narrows the list to files with one tag.

The upload form's gear opens chunk settings. **Chunk size** is the number of characters per piece; **Overlap** is the number carried into the next piece. Keep the current values for the first exercise. If you change them, test a small upload and check whether the retrieved passages still contain the facts you need.

### Select how the conversation uses the document

Open the folder icon in the conversation toolbar. The number beside it is how many sources the conversation uses.

**On the left** are all your sources in one list: files, folders, libraries, knowledge graphs and media. Search by name, choose a type above the list, filter by tag, or sort by date or name. Choose a row to add it; choose it again to remove it.

**On the right**, under **In this chat**, is what the conversation uses, in two sections:

| Section                         | What the model receives                                           | Use it for                                                          |
| ------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| **Searched**                    | The passages that best match each question.                       | A specific question in a longer document, or many documents.        |
| **Read in full (full context)** | The whole text, with every message, as long as it fits the model. | A short document, an overall summary or a question about structure. |

New picks are **Searched**. A file that is not indexed is read in full, since it can't be searched. To change one, use the switch on its row: the magnifier searches it, the book reads it in full. Libraries and knowledge graphs are always searched, and images are always sent whole.

**Read in full (full context)** shows how many tokens those sources take and how many the model can read. The numbers turn red when they don't fit. You can still send; to stay within the limit, switch some sources to search, remove them, or pick a model with a larger context window.

A folder stays live: files you add to it later are used from your next message. Your picks and search settings are saved with the conversation.

When you share a conversation, people who copy it get the files its folders and graphs held when you shared it. Files you add later stay private until you share it again.

Some rows carry a note. An underlined one opens the page where you can fix it:

- **Still processing** files can be picked when processing finishes; you don't need to reload the page.
- **Failed** and **Needs OCR** files show the reason when you point at the note.
- **Not indexed** files can be read in full but not searched. In a folder, search skips them.

Picking a knowledge graph searches its documents and switches the search style to **Graph**. Answers use only the relationships of the graphs you picked, even when another graph covers the same files. A graph with names only has no relationships to use.

Use **Clear all** to start over, and **Done** to close the picker.

#### Change how the conversation searches

The settings are folded away under the **Searched** heading, and appear once something is searched. Choose the heading's summary, such as **Thorough, 4 passages**, to show or hide them.

- **Fast** makes one direct lookup.
- **Thorough** looks wider, then keeps the best passages.
- **Autonomous** lets the model search again until it has enough.
- **Graph** works like Thorough and also follows names across documents.

These are search choices, separate from **Basic** and **Advanced** upload processing.

| Setting           | What it changes                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Passages**      | How many passages the model gets, from 1 to 20. More passages can increase token usage; they do not necessarily improve the answer.                                                        |
| **Minimum match** | Shown for **Fast** only. Drops passages below this score. A higher value can remove useful matches; at the lowest value it is **Off** and the best passages are kept whatever their score. |

Start with the current values, then change one setting at a time. If a response offers **Show Matched Snippets**, open it and check the passages against your question. The control appears only when snippets were returned. A high score describes a match, not whether the model's claim is correct.

### Sort files into folders

Choose **New folder** on the [Sources](/files) page. To fill it, select files in the list and choose **Add to folder**. A file can be in several folders.

To rename or delete a folder, point at its card, open the menu with the three dots and choose **Rename** or **Delete folder**. When the folder holds files, DARE asks what to do with them: keep them, just outside the folder, or delete them too. Deleted files go to **Recently deleted**, where you can restore them.

**Ask DARE** can sort your files into folders by what they are about, rename folders and take files out of them. It can't delete a folder; that step is yours.

### Try a document exercise

Copy the following into a plain text file named `workshop-note.txt`, then upload it through **Sources**:

```text
Workshop planning note
The workshop is on 18 November 2026.
The venue is Library Room 204.
There are 12 registered participants.
Each participant needs 2 sheets of paper.
The budget has not been set.
```

1. Start a new conversation and add the processed file. It lands under **Searched**; choose the book on its row to move it to **Read in full (full context)**.
2. Send: “Using only workshop-note.txt, give the date, venue and total sheets needed. Quote the lines supporting your answer. If a detail is missing, say it is not stated.”
3. Check the response against the file. It should identify **18 November 2026**, **Library Room 204** and **24 sheets**. The paper total is calculated from two lines; the file does not state that total directly.
4. Ask: “What is the workshop budget?” The file says the budget has not been set. A specific monetary amount would be unsupported.
5. Start another conversation with the same model and question, but leave the file under **Searched**. Compare the passages and answer with the full-text result.

If a passage or fact is missing, check the selected document, processing status and search style before rewriting the question. Open the original file to verify dates, quotations and numerical claims. A citation in a response is not enough by itself.

### Compare two documents

1. Select both processed documents in the conversation's file panel. Check the selection list before sending the question.
2. Name both documents in the request: “Compare the workshop date, venue and participant count in Document A and Document B. Return a table with a separate column for each document, quote the supporting lines and mark missing details as not stated.”
3. Check that the answer includes evidence from **both** files. A search result from one file does not establish what the other says.
4. If one file is missing from the evidence, check its selection and processing status. For short files, compare the result with both under **Read in full (full context)**.

Next: [Save the document instructions as a prompt](/help/user-guide/reusable-prompts).
