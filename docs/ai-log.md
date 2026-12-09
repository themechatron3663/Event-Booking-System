# AI log

Mistakes the AI made, how I caught them, and how they were fixed.

## Build 2: wrong branch instruction

- **What the AI said:** To commit the merge sort, it told me to run `git checkout main` and `git pull` before creating the `build-2` branch.
- **What was wrong:** My `git status` already showed I was on `build-2`. The instruction moved me to `main`, and the commit landed there instead of on the feature branch.
- **How I caught it:** `git checkout -b build-2` said the branch already existed, and the commit output showed `[main 00abf9c]`.
- **Fix:** Switched to `build-2`, cherry-picked the commit (`00abf9c` to `138b1a5`), and reset local `main` to `origin/main`. Nothing was pushed.
- **Lesson:** Read the current branch in `git status` before following any instruction that changes branches.
## Build 2: wrong file name for the merge sort

- **What the AI said:** To create `src/domain/mergeSort.js` and `test/mergeSort.test.js`.
- **What was wrong:** `docs/build-2.md` specifies `src/domain/sorting.js`. The AI chose a name before the spec was read.
- **Fix:** Renamed both files with `git mv` and updated the import in the test.
- **Lesson:** Read the build spec for file names before creating files.