# 08 · Manage photography sessions

## Opening {#opening}

Everything the studio does hangs off one record: the session. Let us create one.

## Sessions {#list}

The workspace opens on your sessions. Add a new one, and a short form appears.

## Plan {#plan}

Name it, choose the service, set the hours in Toronto time, and assign a photographer.

## Conflict {#conflict}

If that photographer is already committed, the save is refused, and your draft stays put.

## Saved {#saved}

Choose someone who is free, save again, and the session is on the books.

## Code {#under-the-hood}

Availability is checked inside the same transaction that saves the session, so two bookings cannot race.

## Recap {#outro}

One record, with everything else built around it.
