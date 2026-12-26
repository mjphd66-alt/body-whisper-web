-- One isolated time box per database. No row means closed.
CREATE TABLE pilot (
  singleton INTEGER NOT NULL PRIMARY KEY CHECK (singleton = 1),
  scope TEXT NOT NULL CHECK (scope IN ('practice', 'approved')),
  batch TEXT NOT NULL UNIQUE CHECK (length(batch) = 32 AND batch NOT GLOB '*[^a-f0-9]*'),
  accepting INTEGER NOT NULL DEFAULT 0 CHECK (accepting IN (0, 1)),
  end_minute INTEGER NOT NULL CHECK (end_minute > 0),
  capacity INTEGER NOT NULL DEFAULT 12 CHECK (capacity BETWEEN 1 AND 20)
);

CREATE TABLE replies (
  batch TEXT NOT NULL REFERENCES pilot(batch) ON DELETE CASCADE,
  undo_digest TEXT NOT NULL CHECK (length(undo_digest) = 64 AND undo_digest NOT GLOB '*[^a-f0-9]*'),
  choice TEXT NOT NULL CHECK (choice IN ('consider', 'free', 'pass', 'withdrawn')),
  PRIMARY KEY (batch, undo_digest)
) WITHOUT ROWID;
