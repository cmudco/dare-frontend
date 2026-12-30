---
title: Knowledge graphs
summary: See the people, places and organizations in a set of documents, and fix how their names are matched.
icon: Network
group: start
order: 4.5
---

# Knowledge graphs

### Build a graph

1. Open [**Knowledge graphs**](/knowledge-graphs) and choose **New graph**.
2. Enter a **Graph name**, pick documents under **Files** or **Folders**, and choose **Create graph**. A folder adds the files it holds at that moment.
3. Wait about a minute. DARE finds the names in the documents and their spellings. This part is free.

If the graph stays empty, check that its documents finished processing in [Sources](/files).

### Read relationships

Names alone show who appears together. Relationships also say how: who married, hired or testified for whom, with the sentence that says so. Reading them is optional and costs credit.

1. Open the graph and choose **Relationships**.
2. Say what you want to learn, then choose **Suggest types**, or add your own. Remove any you don't need.
3. Check the estimated cost and choose **Approve and start**. Nothing is read before you approve.

The page counts the passages read so far. If it says the last run didn't finish, read the reason and run it again. When you add documents later, the graph shows how many are **not read for relationships yet**; approve those to include them.

### Use a graph in a chat

Open **Sources** in a chat and pick the graph. Its documents are searched, and answers can follow the graph's relationships. A graph belongs to chats, not to projects, so pick it in each chat that needs it. You can also ask **Ask DARE** to add a graph to several chats at once.

### Names and their spellings

A knowledge graph shows the names found in the documents you chose. Spellings of one name become
one entry: "Fredk Brown", "Fred'k Brown" and "Frederick Brown" are one person, and so are "Richard
Heyward" and "Richard Hayward". Open a name to see its spellings and the passages it appears in.

DARE scores every pair of names. Short forms ("Benj", "Wm", "Jno"), surnames that sound alike, a
shared document and the same people named nearby all raise the score. A clear match merges, an
unclear one waits for the model check that runs with a relationships read, and the rest stay apart.
A bare "Brown" or "Paul" is only merged when one person with that name appears in its documents.

Names are shared by every graph you build over the same documents, so a fix in one graph shows in
the others.

### Re-check names

Graphs built before the current matching rules may still show variants apart or a bare name inside
one person. Open the graph and press **Re-check names** under its title, then confirm.

1. DARE re-scores the names in this graph's documents. This is free and takes up to a minute.
2. Clear matches merge. Names that an older rule joined and that no longer match are separated.
3. When it finishes, the line next to the button says how many names merged, how many were
   separated and how many pairs wait for review.

Running it again changes nothing unless your documents changed. Merges you made and names you
separated with **Separate** are kept.

### Fix a match yourself

Open a name in the graph. Use **Separate** on a spelling that belongs to someone else, or merge two
entries that are the same. DARE remembers your choice and never undoes it.

### See how an answer used the graph

In a chat that uses a graph, open the answer's sources. **How the graph was used** lists the
relationships the graph followed as plain sentences, such as "Richard Hayward vouched for July
Jenkins", each with the document and source numbers it led to. **Cited** marks the ones the answer
quoted. Choose **Show route map** for the full picture and the counts.

A graph with names only links passages that mention the same names, so it can't follow who
vouched for or married whom. The panel says so; choose **Open relationships** to read
relationships for that graph, then ask again.
