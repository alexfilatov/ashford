# Private map improvements

Open [admin](https://ashfordtogether.co.uk/admin.html) and sign in. Choose **Select an object on the map** in the same tab. Walk or orbit, then click a surface in Today or Possible future. Check the gold circle and correct the suggested name if needed. Click **Improve this object** to queue the marked view. Regular visitors keep their normal idea tools.

The request contains the model screenshot, version, mesh name where available, triangle and instance indices, camera position, world point and your note. Nearby businesses are hints. A whole district or many props can be one mesh. The circle and coordinates disambiguate the selection. Do not include sensitive information. No automatic identification of every object is implied.

## Run a worker

1. Use a trusted checkout of the latest main branch, with Node 22, Git, tar, Bash and the Codex CLI on macOS or Linux. Run `codex login status` to check the account.
2. In admin, expand **Worker setup** and create a private key. Run `npm run improve` in the repository directory. Paste the key at the hidden prompt. The key expires after 24 hours. Replacing or revoking it stops further claims and reports from the previous key. Stop the terminal first to avoid losing an in-progress report.
3. The worker polls every 20 seconds. Each queued selection starts a Codex task on your account with web search and a writable draft folder. This uses your account allowance. Only pair a worker when you intend to process the queue. Use `npm run improve -- --once` for at most one claim. Press Ctrl+C to stop watching. The website alone does not run Codex.
4. Refresh the admin requests to read the result. Look in `~/Ashford drafts/draft-…` for the matching folder, screenshot, selection notes and proposed project files. Each job starts from local Git HEAD. Changes to earlier drafts do not carry over. No Git history, untracked survey inputs or local dependencies are copied.
5. Review the changes against the revision in selection.txt. Verify timestamps, licensing, measurements, neighbouring entrances, the Ashford style book, Today and Possible future. Inspect code before running it. Use the normal reviewed Git workflow to apply and publish accepted files. A draft report is not proof the model matches reality. A missing or unlicensed photo may require a local survey.

The owner can remove waiting or finished requests. This removes the stored request including its screenshot, but local folders must be cleaned up separately. A lost worker assignment times out after an hour. Check the local folder before retrying. The queue holds 25 jobs. A paired worker can claim jobs and report results but has no moderation or publication authority.

For local development use the local admin page and `npm run improve -- --local --once` against the preview server on port 8123. Local jobs disappear when that server stops.
