# SoundByte

Give it a topic and it makes a short two-host podcast about the latest news on that topic. Put the topic on a schedule and a new episode lands in your inbox every day, week or month.

**Live:** [sound-byte-kappa.vercel.app](https://sound-byte-kappa.vercel.app)

![The landing page: a bored cat in old headphones next to a radio you can switch on](docs/screenshots/landing.jpg)

I built it alone, frontend to deployment, in the second half of 2025. My own daily digest has produced 291 episodes so far (December 2026).

## Why I built it

I learn best through audio. Podcasts turned my commute from dead time into learning time. But daily news doesn't come as a podcast. It comes as articles, newsletters and feeds that pile up faster than I can read them.

Then I fell for Google's NotebookLM and the way it turns dense material into two people talking. I wanted the same thing for news, running by itself, on topics I pick. SoundByte is that.

## What it does

**The table.** Once you're logged in, everything is on a marble table in the same old coffee shop. Every show is a handwritten bill. You pick one up to listen, change it or read its episodes. The telephone shakes when there's an episode you haven't heard, the teapot takes your questions, and the order book is where you order a new show. Every paper has its own address, so Back puts it down again.

**Shows.** The code calls them digests. Pick a topic, how often you want it (daily, weekly or monthly), how long (2, 5 or 10 minutes) and what time. The first episode comes right away, or the next time the clock hits the time you chose. After that they repeat from there: every day, every 7 days, or on the same date each month. SoundByte generates each episode on schedule, emails you a link with the first line of the script, and keeps every episode in a list you can play back.

**Style.** Each show also has a language, a mood and a pair of hosts. It can be in English or Thai. The mood is News (a host asks, a guest explains, several stories), Friends (two old friends and one true story) or Spicy (she tells one true story and holds nothing back, with some rude words). The hosts are Classic, who are clear and friendly, or Street, a rougher pair who only speak Thai.

**Ask me anything.** A chat where you ask about the news. The assistant decides for itself when it needs to search the web, then offers to turn its answer into a two-host audio clip you can play right there.

| | |
|---|---|
| ![Dashboard with a digest card and its latest episode](docs/screenshots/dashboard.jpg) | ![Episode list for one digest](docs/screenshots/episodes.jpg) |
| Your digests, each with its latest episode | Every episode is kept and playable |

Setting up a digest takes nine fields:

<p align="center">
  <img src="docs/screenshots/create-digest.jpg" alt="Form for creating a digest" width="680">
</p>

The Playground, after asking for the week's space news and saying yes to an audio recap:

<p align="center">
  <img src="docs/screenshots/playground.jpg" alt="Playground chat with a news answer and an audio clip" width="760">
</p>

## How an episode gets made

```mermaid
flowchart LR
    A[Episode alarm] --> B[Research<br/>Gemini + Google Search]
    B --> C[Script<br/>Gemini]
    C --> D[Audio<br/>Gemini TTS, two voices]
    D --> E[Store<br/>S3 + PostgreSQL]
    E --> F[Email<br/>Resend]
```

1. **Research.** Gemini, grounded with Google Search, is asked for the news on your topic from the past day, week or month, matching how often the digest runs. Longer episodes ask for more news. It first puts every event on a timeline as old, done or planned, so that planned events aren't reported as if they had happened. Friends and Spicy ask for something else: everything about the one story that's best to tell out loud, or two for ten minutes. The titles from the digest's last ten episodes go along with the question, so the same story isn't picked again. An answer without sources is never used. The sources are saved with the episode.
2. **Script.** A second Gemini call rewrites the research as a conversation between a host and a guest, sized to the length you picked: about 175 words per minute in English, 760 letters in Thai, which has no spaces between words. News goes story by story. Friends and Spicy use a stronger model, because telling a story is harder than retelling the news. The script may only say what the research says, so when there isn't much news the episode ends early. Writers still add things, so a third call, to the stronger model, compares every script with the research line by line and rewrites only the lines that go further. It doesn't catch everything. In a small test, with the mistakes marked before the check ran, it caught 7 of the 12 lines that went too far in two stories, one of them also used to improve the check, and fixed 3 of the 4 clear mistakes in four news scripts.
3. **Audio.** The script is split into speaker turns and sent to Gemini's text-to-speech model in one call, with a different voice for each speaker. It comes back as an MP3, about 1 MB per minute. The Street hosts work differently, see below.
4. **Storage.** The MP3 goes to S3. The transcript, the sources and the audio link go into PostgreSQL as one delivery.
5. **Email.** Resend sends you the link and a short preview. If that fails, it's tried again after 10 seconds and once more after a minute. Every try carries the same key, so Resend never sends the same episode twice.

The server asks the database once when the next episode is due and sets a timer for it. The database bills by the hour it's awake and falls asleep when nobody uses it, so checking every minute would keep it awake all month. Adding or changing a digest sets the timer again, and the server also looks every six hours in case it missed something. When the timer goes off, every digest that's due runs, longest waiting first and five at a time. Google allows ten recordings a minute and an episode takes about 40 seconds, so five stays under that. The Street hosts need more recordings for one episode, so when Google says to wait a few seconds, the server does. Nobody gets two episodes made at the same moment, which keeps token counts right and stops one person with many digests from holding up the rest. Before it starts an episode it moves that digest's time an hour ahead in the database. Only one server can do that, so the same episode is never made twice, even when an old and a new server overlap during a deploy. If any step before the email fails, the run stops there, so a failed search or a missing script doesn't get turned into a bad episode, and no tokens are used. A failed episode is tried again an hour later, and once more an hour after that. Then it's skipped until the next scheduled one, so a broken digest can't keep running up costs. Episodes a digest missed while it was paused are skipped too, and it carries on at its next normal time. When a second try fails too, or an episode was made but couldn't be emailed, the owner gets an email with the reasons, at most once a day. If someone has run out of tokens, the episode is skipped the same way, before any model is called, and the table shows when episodes start again.

While an episode is being made, its paper on the table says which of the three steps it's on and about how long is left. The models don't report progress, so the time is an estimate: every episode saves how long its research, script and voices took, and the average of the last ten with the same length, mood and hosts sets the clock. Until there is one, only the step is shown. A step that runs late holds the clock at its end. The page asks the server every five seconds, and only while something is being made. It knows when each digest is due, so an open page also asks at that moment, and the news shows up without a reload. "Make one now" is off meanwhile, and the server refuses a second episode of the same digest too. The list of episodes in progress lives in the server's memory, so running more than one server would mean moving it to the database.

Every episode email has an unsubscribe link that stops that one digest without logging in. The link is signed with its own key, so it can't be used for anything else, and it never expires, so it still works in old emails. The emails also carry the headers for one-click unsubscribe (RFC 8058), so Gmail and others can show their own Unsubscribe button.

## Decisions worth explaining

### Railway for the backend, Vercel for the frontend

I first deployed the API on Vercel and it couldn't handle the long-running audio generation. Serverless functions have an execution time limit, and nothing stays running between requests, while the scheduler needs a process that is always on. So the backend is a plain Express server on Railway with a `/health` endpoint. The cost is that uptime and restarts are now my problem.

An update can stop the server in the middle of an episode. The old server then hands that episode to the new one, which starts it again within about a minute. This needs two Railway settings: 10 seconds of draining time (the default is 0), and `node src/server.js` as the start command, because `npm start` doesn't pass on the stop signal. After a crash there's no signal, so the episode waits for its next try, up to an hour later. An episode that was finished but not emailed yet isn't lost either: a minute after it starts, the new server looks for those from the last day and sends them.

### Voices of our own

The Street hosts aren't in Google's list. I described each voice in words and Google's voice design made them, without copying a real person. One recording can't have two voices like that: when I tried, some of her lines came out much lower, close to his. So each person is recorded alone, several lines at a time, with a long pause between lines. The server then finds the cuts. It knows from the text roughly how long each line should take, tries every way to cut at the pauses, and keeps the best fit. If the lines can't be told apart, it records them again in two halves. After that every line gets the same loudness, the conversation is put back in order, and it's turned into an MP3. These voices belong to my Google project, so with your own key you'd design your own pair and put their names in `showStyles.js`.

### A token budget per user

Every call to a model costs me money, so every account has a monthly budget: 50,000 tokens on the free plan, enough for one weekly digest and some chat, and 500,000 on Pro. A chat message is checked against the budget before the model is called. A digest is only accepted if a full month of it fits the plan (a daily 2-minute digest needs 150,000 tokens). Tokens are then set aside for every episode it still has to make before the budget refills, so chatting can't use them up. That amount isn't stored. It's counted from the digest's own schedule each time it's needed, so it stays right when someone pauses, edits or deletes a digest halfway through the month. Extra episodes made with "Make one now" come out of what's left. Usage is stored per billing period: 30 days on the free plan, and the month Stripe bills for on Pro. An account with the `admin` role gets what Pro gets without paying. Nothing on the site or in the API can set that role. It's only changed by hand in the database, and the bigger budget starts with the next refill.

### Stripe webhooks, processed once

Stripe can deliver the same event more than once. The webhook handler verifies the signature, records each event ID in its own table, and skips any event already marked as processed.

Events can also arrive late or in the wrong order. So an event about a plan only tells us to look: the server asks Stripe for the plan's current status and saves that, not what the event says.

### One plan per person

When a renewal fails, Stripe keeps the plan open and retries the card. Paying again at that point would leave someone with two plans, so we email them once, and a note on the table asks them to update their card instead. Until the payment goes through they have the free plan's 50,000 tokens. Their digests stay on, so everything carries on once they've paid. Before a checkout opens, the server also closes any payment page they left open and asks Stripe whether they already have a plan. It asks Stripe because our own database can be a few seconds behind.

I can also give someone Pro by hand in Stripe. A plan made that way doesn't say which account it's for, so the server finds the person by their Stripe customer number. If they pay for a plan too, ending the gift doesn't take Pro away.

### Login

You can sign in with email and password, Google or GitHub. Access tokens last 15 minutes. Refresh tokens last 7 days, live in the database, and are replaced every time they are used, so an old one stops working after a refresh or a logout. The browser keeps both in localStorage, because Safari blocks cookies between the site and the API. All tabs share one login, and they take turns refreshing so two of them never use the same token. After a Google or GitHub login the server redirects back with a one-time code and the browser exchanges it for tokens, which keeps the tokens out of the URL. An email only counts if Google or GitHub has confirmed it. If an account was made with a password and nobody had proved the email was theirs, the first Google or GitHub login with that email takes it over: the password and all other logins are removed. After 10 wrong passwords in 15 minutes, logins from that connection are blocked until the 15 minutes are up. A password reset link is signed with the current password's hash, so it works once and needs no table of its own. It expires after an hour, and using it logs the account out everywhere.

Anyone can type someone else's address when they sign up, so a new account gets no episodes until its email is confirmed. We send a link that works for 24 hours. It only works while you're signed in to that same account, so a stranger who gets one by mistake can't confirm an account they didn't make. A digest set to start right away starts the moment the email is confirmed. Google and GitHub logins with a confirmed email skip this, and so does anyone who has used a password reset link. Episodes only ever go to the account's own address. One inbox gets at most 5 confirm emails and 5 reset emails a day, whoever asks. Gmail delivers `a.nn+1@gmail.com` and `ann@gmail.com` to the same person, so those count as one inbox. One connection can make 20 accounts per 15 minutes.

People can delete their account themselves, on the "Your account" paper. It ends their plan and removes them from Stripe first, then erases their audio files, and their data goes last. If a step fails, the account stays and they can try again. Stripe keeps its own record of past payments. Deleting a single episode, digest or chat erases its audio files too, so old links stop working.

### The chat assistant

The chat runs OpenAI's GPT-6.2 with two tools: search the news, and generate audio. The model chooses when to call them, capped at five steps per message. The audio tool only accepts a script already written as host and guest lines, and the prompt makes the assistant offer audio first and wait for a clear yes before generating it.

## Stack

| | |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express 5, Prisma, PostgreSQL (12 tables) |
| AI | Gemini 3.5 Flash-Lite (research with Google Search), Gemini 3.1 Flash-Lite (news scripts), Gemini 3.8 Flash (stories, and the fact check of every script), Gemini 3.8 Flash TTS (audio), GPT-6.2 through the Vercel AI SDK (chat) |
| Services | AWS S3, Resend, Stripe, Passport (Google and GitHub) |
| Hosting | Vercel (frontend), Railway (API) |

## Run it locally

You need Node 20 or newer, a PostgreSQL database, and keys for OpenAI, Google AI Studio, AWS S3, Resend and Stripe. `backend/.env.example` and `frontend/.env.example` list every variable.

```bash
git clone https://github.com/TECHINNNNNNNN/SoundByte.git

cd SoundByte/backend
npm install
cp .env.example .env      # then fill in your keys
npx prisma migrate dev
npm run dev               # API on http://localhost:3000

cd ../frontend
npm install
cp .env.example .env      # set VITE_API_URL=http://localhost:3000/api
npm run dev               # app on http://localhost:5173
```

Run the tests with `npm test` in `backend` or `frontend` (needs Node 22.18 or newer).

## File map

Started December 2026. New files are added here.

| File | What it does |
|---|---|
| `backend/src/utils/isAllowedOrigin/isAllowedOrigin.js` | Decides whether a request came from our own site |
| `backend/src/utils/isAllowedOrigin/isAllowedOrigin.test.js` | Tests that decision |
| `backend/src/services/getPeriodStart/getPeriodStart.js` | Reads when a Stripe subscription's paid period starts |
| `backend/src/services/getPeriodStart/getPeriodStart.test.js` | Tests that date |
| `backend/src/services/billingPeriod/billingPeriod.js` | Works out which month someone's tokens are counted in |
| `backend/src/services/billingPeriod/billingPeriod.test.js` | Tests that, also when a plan ended early |
| `backend/src/services/getPeriodEnd/getPeriodEnd.js` | Reads when a Stripe subscription's paid period ends |
| `backend/src/services/getPeriodEnd/getPeriodEnd.test.js` | Tests that date |
| `backend/src/services/isLateMessage/isLateMessage.js` | Spots Stripe messages that arrive out of order |
| `backend/src/services/isLateMessage/isLateMessage.test.js` | Tests that rule |
| `backend/src/services/planJustEnded/planJustEnded.js` | Tells whether a plan ended just now, so someone starts over on free only once |
| `backend/src/services/planJustEnded/planJustEnded.test.js` | Tests that rule |
| `backend/src/services/findPlanOwner/findPlanOwner.js` | Finds whose Stripe plan it is, also when it was made by hand |
| `backend/src/services/findPlanOwner/findPlanOwner.test.js` | Tests that search |
| `backend/src/services/currentPlan/currentPlan.js` | Asks Stripe how a plan is now, and uses another active one if it stopped |
| `backend/src/services/currentPlan/currentPlan.test.js` | Tests which plan it picks |
| `backend/src/services/hasOpenPlan/hasOpenPlan.js` | Asks Stripe whether someone already has a plan, paid or not |
| `backend/src/services/hasOpenPlan/hasOpenPlan.test.js` | Tests which plans count |
| `backend/src/services/closeCheckouts/closeCheckouts.js` | Closes payment pages someone left open |
| `backend/src/services/closeCheckouts/closeCheckouts.test.js` | Tests that it leaves other people's alone |
| `backend/src/services/paymentFailed/paymentFailed.js` | Tells whether someone's last payment didn't go through |
| `backend/src/services/paymentFailed/paymentFailed.test.js` | Tests that |
| `backend/src/services/lowerLimit/lowerLimit.js` | Lowers this month's token limit when someone stops paying |
| `backend/src/services/lowerLimit/lowerLimit.test.js` | Tests that it keeps what was used |
| `backend/src/services/emailPaymentFailed/emailPaymentFailed.js` | Emails someone that their Pro payment failed |
| `backend/src/services/emailPaymentFailed/emailPaymentFailed.test.js` | Tests what it says and that it tries again |
| `backend/src/services/digestProblem/digestProblem.js` | Decides whether a digest is allowed on someone's plan |
| `backend/src/services/digestProblem/digestProblem.test.js` | Tests each limit |
| `backend/src/services/digestTextProblem/digestTextProblem.js` | Checks a digest's title and topic |
| `backend/src/services/digestTextProblem/digestTextProblem.test.js` | Tests blank, too long and odd ones |
| `backend/src/services/createNewsTool/createNewsTool.js` | Lets the chat look up news from today, this week or this month |
| `backend/src/services/createNewsTool/createNewsTool.test.js` | Tests each period |
| `backend/src/utils/todayLine/todayLine.js` | Tells the chat what day it is |
| `backend/src/utils/todayLine/todayLine.test.js` | Tests that, around midnight and New Year |
| `backend/src/utils/nowLine/nowLine.js` | Tells the news step what day and time it is |
| `backend/src/utils/nowLine/nowLine.test.js` | Tests that |
| `backend/src/utils/newsAfterTimeline/newsAfterTimeline.js` | Cuts off the timeline that the news step writes first |
| `backend/src/utils/newsAfterTimeline/newsAfterTimeline.test.js` | Tests that, also when there is no timeline |
| `backend/src/middleware/socialLogin/socialLogin.js` | Finishes a Google or GitHub login, or brings people back to the login page with a reason |
| `backend/src/middleware/socialLogin/socialLogin.test.js` | Tests logging in, canceling and failing |
| `frontend/src/utils/loginProblem/loginProblem.ts` | Words for a Google or GitHub login that didn't work |
| `frontend/src/utils/loginProblem/loginProblem.test.js` | Tests those words |
| `frontend/src/hooks/useEnter/useEnter.ts` | Where people go once they're logged in: the payment page if they pressed "Get Pro", otherwise the table |
| `frontend/src/utils/serverMessage/serverMessage.ts` | Reads what the server says went wrong |
| `frontend/src/utils/serverMessage/serverMessage.test.js` | Tests that, also when it says nothing |
| `frontend/src/utils/proWish/proWish.ts` | Remembers that someone pressed "Get Pro" until they're logged in, also while they're away at Google or GitHub |
| `frontend/src/utils/proWish/proWish.test.js` | Tests that it's remembered, and forgotten when they start free instead |
| `backend/src/services/notBlank/notBlank.js` | Leaves empty chat replies out |
| `backend/src/services/createAudioTool/createAudioTool.js` | Lets the chat make audio for one message, and only that one |
| `backend/src/services/createAudioTool/createAudioTool.test.js` | Tests two people asking at once |
| `backend/src/services/skipFailedEpisode/skipFailedEpisode.js` | Decides when to stop retrying a failed episode |
| `backend/src/services/skipFailedEpisode/skipFailedEpisode.test.js` | Tests the three tries |
| `backend/src/services/checkLogin/checkLogin.js` | Checks an email and password without giving away who has an account |
| `backend/src/services/checkLogin/checkLogin.test.js` | Tests who gets in, and that every answer takes the same work |
| `backend/src/middleware/limitLogins/limitLogins.js` | Limits wrong passwords to 10 per 15 minutes from one connection |
| `backend/src/middleware/limitLogins/limitLogins.test.js` | Tests that limit |
| `backend/src/utils/confirmedEmail/confirmedEmail.js` | Reads the email that Google or GitHub has confirmed |
| `backend/src/utils/confirmedEmail/confirmedEmail.test.js` | Tests that unconfirmed ones are ignored |
| `backend/src/services/createAccount/createAccount.js` | Makes an account for someone who signs up with a password |
| `backend/src/services/createAccount/createAccount.test.js` | Tests that nobody can sign up as an admin |
| `backend/src/services/isAdmin/isAdmin.js` | Tells whether an account is an admin |
| `backend/src/services/isAdmin/isAdmin.test.js` | Tests that nobody else counts as one |
| `backend/src/services/claimAccount/claimAccount.js` | Gives an account to the person who proved the email is theirs |
| `backend/src/services/claimAccount/claimAccount.test.js` | Tests that every other login is removed |
| `backend/src/utils/isAccessToken/isAccessToken.js` | Tells the 15-minute token from the 7-day one |
| `backend/src/utils/isAccessToken/isAccessToken.test.js` | Tests that difference |
| `backend/src/utils/loginCode/loginCode.js` | Makes the one-time code a browser swaps for a login after Google or GitHub |
| `backend/src/utils/loginCode/loginCode.test.js` | Tests that it's long, random and safe to put in a link |
| `backend/src/services/cancelSessions/cancelSessions.js` | Cancels someone's login when they log out |
| `backend/src/services/cancelSessions/cancelSessions.test.js` | Tests that only their own login is cancelled |
| `backend/src/services/sendResetEmail/sendResetEmail.js` | Emails someone a link to set a new password |
| `backend/src/services/sendResetEmail/sendResetEmail.test.js` | Tests who gets it and how long it lasts |
| `backend/src/services/resetPassword/resetPassword.js` | Sets the new password from that link |
| `backend/src/services/resetPassword/resetPassword.test.js` | Tests that old, used and fake links are refused |
| `backend/src/utils/resetSecret/resetSecret.js` | Makes the key that signs a reset link, so it works once |
| `backend/src/utils/resetSecret/resetSecret.test.js` | Tests that key |
| `backend/src/middleware/limitResetEmails/limitResetEmails.js` | Limits reset emails to 5 per 15 minutes from one connection |
| `backend/src/middleware/limitResetEmails/limitResetEmails.test.js` | Tests that limit |
| `backend/src/utils/visitorKey/visitorKey.js` | Tells one internet connection from another |
| `backend/src/utils/visitorKey/visitorKey.test.js` | Tests that |
| `frontend/src/components/AuthCard.tsx` | The heading and card shared by the password, unsubscribe and confirm pages |
| `frontend/src/components/ForgotPassword.tsx` | Page that asks for a reset email |
| `frontend/src/components/ResetPassword.tsx` | Page where you choose the new password |
| `backend/src/services/stopDigest/stopDigest.js` | Stops a digest from the link in its emails |
| `backend/src/services/stopDigest/stopDigest.test.js` | Tests that it stops only that digest, and refuses fake links |
| `backend/src/utils/unsubscribeLink/unsubscribeLink.js` | Makes that link |
| `backend/src/utils/unsubscribeLink/unsubscribeLink.test.js` | Tests that it points at one digest and never expires |
| `backend/src/utils/unsubscribeHeaders/unsubscribeHeaders.js` | Lets Gmail and others show their own Unsubscribe button |
| `backend/src/utils/unsubscribeHeaders/unsubscribeHeaders.test.js` | Tests that the button points at one digest |
| `backend/src/utils/unsubscribeSecret/unsubscribeSecret.js` | Makes the key that signs it |
| `backend/src/utils/unsubscribeSecret/unsubscribeSecret.test.js` | Tests that it isn't the login key |
| `frontend/src/components/Unsubscribe.tsx` | Page with the Stop button |
| `backend/src/services/sendConfirmEmail/sendConfirmEmail.js` | Emails someone a link to confirm their address |
| `backend/src/services/sendConfirmEmail/sendConfirmEmail.test.js` | Tests who gets it, how long it lasts, and that nothing they typed is in it |
| `backend/src/services/confirmEmail/confirmEmail.js` | Confirms the email from that link |
| `backend/src/services/confirmEmail/confirmEmail.test.js` | Tests that old, fake and other people's links are refused |
| `backend/src/utils/confirmSecret/confirmSecret.js` | Makes the key that signs the link |
| `backend/src/utils/confirmSecret/confirmSecret.test.js` | Tests that key |
| `backend/src/services/startWaitingDigests/startWaitingDigests.js` | Starts the digests that were waiting for a confirmed email |
| `backend/src/services/startWaitingDigests/startWaitingDigests.test.js` | Tests that it leaves all others alone |
| `backend/src/middleware/limitEmails/limitEmails.js` | Limits confirm and reset emails to 5 of each a day for one inbox |
| `backend/src/middleware/limitEmails/limitEmails.test.js` | Tests that limit, and which requests don't count |
| `backend/src/utils/inboxKey/inboxKey.js` | Tells which spellings of an address reach the same inbox |
| `backend/src/utils/inboxKey/inboxKey.test.js` | Tests that, with Gmail's dots and the + |
| `backend/src/middleware/limitSignUps/limitSignUps.js` | Limits new accounts to 20 per 15 minutes from one connection |
| `backend/src/middleware/limitSignUps/limitSignUps.test.js` | Tests that limit |
| `backend/src/middleware/limitTakenEmails/limitTakenEmails.js` | Limits "This email already has an account" answers to 20 per 15 minutes from one connection |
| `backend/src/middleware/limitTakenEmails/limitTakenEmails.test.js` | Tests that limit, and which answers don't count |
| `frontend/src/components/ConfirmEmail.tsx` | Page that the link opens |
| `frontend/src/components/SendConfirmEmail.tsx` | Button that sends a new link |
| `backend/src/utils/tidyName/tidyName.js` | Takes extra spaces out of a name, and refuses empty ones or ones over 50 characters |
| `backend/src/utils/tidyName/tidyName.test.js` | Tests that |
| `backend/src/services/changeName/changeName.js` | Changes someone's name |
| `backend/src/services/changeName/changeName.test.js` | Tests which names are refused and that nothing else changes |
| `backend/src/services/deleteAccount/deleteAccount.js` | Erases someone's account and everything in it |
| `backend/src/services/deleteAccount/deleteAccount.test.js` | Tests the order, and that the account stays if a step fails |
| `backend/src/services/deleteCustomer/deleteCustomer.js` | Ends someone's plans and removes them from Stripe |
| `backend/src/services/deleteCustomer/deleteCustomer.test.js` | Tests that unpaid plans end too |
| `backend/src/services/deleteAudio/deleteAudio.js` | Erases audio files from S3 |
| `backend/src/services/deleteAudio/deleteAudio.test.js` | Tests that it notices files it couldn't erase |
| `backend/src/services/canAffordEpisode/canAffordEpisode.js` | Checks if someone has the tokens for a scheduled episode |
| `backend/src/services/canAffordEpisode/canAffordEpisode.test.js` | Tests that check |
| `backend/src/services/outOfTokensUntil/outOfTokensUntil.js` | Works out when episodes start again after someone runs out of tokens |
| `backend/src/services/outOfTokensUntil/outOfTokensUntil.test.js` | Tests that date |
| `backend/src/services/episodesLeft/episodesLeft.js` | Counts the episodes a digest still has before the tokens refill |
| `backend/src/services/episodesLeft/episodesLeft.test.js` | Tests that count for daily, weekly and monthly |
| `backend/src/services/digestsThatFit/digestsThatFit.js` | Picks the digests that get tokens set aside |
| `backend/src/services/digestsThatFit/digestsThatFit.test.js` | Tests that one too big for the plan stays out |
| `backend/src/services/tokensShort/tokensShort.js` | Checks if there are enough tokens for a new or changed digest |
| `backend/src/services/tokensShort/tokensShort.test.js` | Tests that check, also for switching a paused one back on |
| `backend/src/services/moreTokens/moreTokens.js` | Tells someone without enough tokens what they can do: wait, upgrade or update their card |
| `backend/src/services/moreTokens/moreTokens.test.js` | Tests that each person gets the right advice |
| `backend/src/utils/escapeHtml/escapeHtml.js` | Makes a digest's title and preview safe to put in an email |
| `backend/src/utils/escapeHtml/escapeHtml.test.js` | Tests that |
| `backend/src/utils/jwt.test.js` | Tests that two logins in the same second get different tokens |
| `backend/src/services/episodeAlarm/episodeAlarm.js` | Wakes the server up when the next episode is due |
| `backend/src/services/episodeAlarm/episodeAlarm.test.js` | Tests that it's on time and lets the database sleep |
| `backend/src/services/claimEpisode/claimEpisode.js` | Makes sure only one check works on an episode |
| `backend/src/services/claimEpisode/claimEpisode.test.js` | Tests that two checks can't both get it |
| `backend/src/utils/schedule.js` | Works out when a digest runs next, in the person's own time zone |
| `backend/src/utils/schedule.test.js` | Tests that it always moves forward, also where the clocks skip midnight |
| `backend/src/utils/lastRunAt/lastRunAt.js` | Works out when a digest was last due |
| `backend/src/utils/lastRunAt/lastRunAt.test.js` | Tests that time, also when the clocks change |
| `backend/src/services/firstEpisode/firstEpisode.js` | Works out when a new digest's first episode is due |
| `backend/src/services/firstEpisode/firstEpisode.test.js` | Tests right away and a chosen time |
| `backend/src/services/nextEpisodeAt/nextEpisodeAt.js` | Works out when the next episode is due, once one is made |
| `backend/src/services/nextEpisodeAt/nextEpisodeAt.test.js` | Tests that time, also around midnight |
| `backend/src/services/planNextEpisode/planNextEpisode.js` | Saves that time, unless the schedule was changed meanwhile |
| `backend/src/services/planNextEpisode/planNextEpisode.test.js` | Tests both |
| `backend/src/services/nextAfterPause/nextAfterPause.js` | Works out when a paused digest carries on once it's switched back on |
| `backend/src/services/nextAfterPause/nextAfterPause.test.js` | Tests that missed episodes are skipped and it keeps its day and time |
| `backend/src/services/workThrough/workThrough.js` | Works through a queue with several workers at once |
| `backend/src/services/workThrough/workThrough.test.js` | Tests that every job is done once and never too many at a time |
| `backend/src/services/episodeHandover/episodeHandover.js` | Hands unfinished episodes to the next server when an update stops this one |
| `backend/src/services/episodeHandover/episodeHandover.test.js` | Tests stopping while an episode is being taken, made and emailed |
| `backend/src/services/takeDueDigest/takeDueDigest.js` | Gives a worker the digest that has waited longest |
| `backend/src/services/takeDueDigest/takeDueDigest.test.js` | Tests that order, and that nobody gets two at once |
| `backend/src/services/newsAmount/newsAmount.js` | Decides how much news to ask for, by episode length |
| `backend/src/services/newsAmount/newsAmount.test.js` | Tests that |
| `backend/src/services/newsWithSources/newsWithSources.js` | Asks for the news again when it comes without sources |
| `backend/src/services/newsWithSources/newsWithSources.test.js` | Tests that, and that it gives up after three tries |
| `backend/src/services/storySearch/storySearch.js` | What to search for when a show tells a story |
| `backend/src/services/storySearch/storySearch.test.js` | Tests the length, the period, and that old stories are left out |
| `backend/src/services/storiesTold/storiesTold.js` | Finds the titles of the stories a digest already told |
| `backend/src/services/storiesTold/storiesTold.test.js` | Tests that |
| `backend/src/services/format.service.js` | Turns the research into a script for two hosts |
| `backend/src/services/format.service.test.js` | Tests that the script is long enough, that every script is checked, and that it fails when the model does, instead of making something up |
| `backend/src/services/showStyles/showStyles.js` | The languages, moods and hosts a show can have |
| `backend/src/services/showStyleProblem/showStyleProblem.js` | Checks that a show's language, mood and hosts go together |
| `backend/src/services/showStyleProblem/showStyleProblem.test.js` | Tests that, also with odd values |
| `backend/src/services/scriptLength/scriptLength.js` | Works out how much to write for an episode, in English words or Thai letters |
| `backend/src/services/scriptLength/scriptLength.test.js` | Tests both languages |
| `backend/src/services/newsScript/newsScript.js` | Writing instructions for the News mood |
| `backend/src/services/newsScript/newsScript.test.js` | Tests the length and language they ask for |
| `backend/src/services/friendsScript/friendsScript.js` | Writing instructions for the Friends mood |
| `backend/src/services/friendsScript/friendsScript.test.js` | Tests the length, language, day and number of stories |
| `backend/src/services/spicyScript/spicyScript.js` | Writing instructions for the Spicy mood |
| `backend/src/services/spicyScript/spicyScript.test.js` | Tests the length and language, and that they forbid teasing real people |
| `backend/src/services/storyFacts/storyFacts.js` | The rules about facts that Friends and Spicy share |
| `backend/src/services/storyFacts/storyFacts.test.js` | Tests that the day and the limits are in them |
| `backend/src/services/checkFacts/checkFacts.js` | Compares a script with the news and fixes the lines that go further |
| `backend/src/services/checkFacts/checkFacts.test.js` | Tests that it changes only those lines, and fails when there was no real check |
| `backend/src/services/askForSpeech/askForSpeech.js` | Sends lines to Google's voices, and waits when it's told to |
| `backend/src/services/askForSpeech/askForSpeech.test.js` | Tests the waiting, and that it doesn't wait for hours |
| `backend/src/services/speakLines/speakLines.js` | Records several lines in one voice |
| `backend/src/services/speakLines/speakLines.test.js` | Tests what is sent and what comes back |
| `backend/src/services/recordOwnVoices/recordOwnVoices.js` | Records an episode with the Street hosts, each person alone |
| `backend/src/services/recordOwnVoices/recordOwnVoices.test.js` | Tests the grouping, the second try with fewer lines, and failures |
| `backend/src/utils/findAudio/findAudio.js` | Finds the audio in an answer from Google |
| `backend/src/utils/findAudio/findAudio.test.js` | Tests that |
| `backend/src/utils/soundLevels/soundLevels.js` | Measures how loud a recording is, every 20 milliseconds |
| `backend/src/utils/soundLevels/soundLevels.test.js` | Tests that |
| `backend/src/utils/cutAtPauses/cutAtPauses.js` | Cuts one recording into its lines |
| `backend/src/utils/cutAtPauses/cutAtPauses.test.js` | Tests that a breath isn't mistaken for the end of a line |
| `backend/src/utils/tidySound/tidySound.js` | Cuts silence and stray breaths off a line and evens out its loudness |
| `backend/src/utils/tidySound/tidySound.test.js` | Tests that, and that a silent line is refused |
| `backend/src/utils/joinLines/joinLines.js` | Puts the lines of a conversation one after another |
| `backend/src/utils/joinLines/joinLines.test.js` | Tests the pauses, and that a louder line grows instead of jumping |
| `backend/src/utils/encodeMp3/encodeMp3.js` | Turns a recording into an MP3 |
| `backend/src/utils/encodeMp3/encodeMp3.test.js` | Tests that, also with two at once |
| `backend/src/utils/splitNote/splitNote.js` | Takes the acting note off the front of a line |
| `backend/src/utils/splitNote/splitNote.test.js` | Tests that other brackets are left alone |
| `backend/src/utils/plainTranscript/plainTranscript.js` | Makes the script as people should read it, without acting notes |
| `backend/src/utils/plainTranscript/plainTranscript.test.js` | Tests that nothing else changes |
| `backend/src/utils/previewText/previewText.js` | Picks the first line of an episode for the email |
| `backend/src/utils/previewText/previewText.test.js` | Tests that a long Thai line is cut between letters |
| `frontend/src/utils/showStyles/showStyles.ts` | The same choices for the form, with what to expect from each |
| `frontend/src/utils/showStyles/showStyles.test.js` | Tests that they match the server's |
| `frontend/src/utils/startingLanguage/startingLanguage.ts` | Picks the language the form starts with |
| `frontend/src/utils/startingLanguage/startingLanguage.test.js` | Tests that |
| `backend/src/utils/audioFormat/audioFormat.js` | Tells whether an audio file is really an MP3 or a WAV |
| `backend/src/utils/audioFormat/audioFormat.test.js` | Tests that |
| `backend/src/services/emailEpisode/emailEpisode.js` | Emails a finished episode, with up to three tries |
| `backend/src/services/emailEpisode/emailEpisode.test.js` | Tests those tries, and that a stopped digest gets no email |
| `backend/src/services/emailUnsent/emailUnsent.js` | Emails finished episodes that a restart kept from going out |
| `backend/src/services/emailUnsent/emailUnsent.test.js` | Tests which ones are sent and which are left alone |
| `backend/src/utils/tryAgain/tryAgain.js` | Runs something again after a wait when it fails |
| `backend/src/utils/tryAgain/tryAgain.test.js` | Tests the waits and when it gives up |
| `backend/src/services/failureAlert/failureAlert.js` | Decides when the owner hears about failed episodes |
| `backend/src/services/failureAlert/failureAlert.test.js` | Tests what counts as a failure, and that it's once a day |
| `backend/src/services/sendFailureEmail/sendFailureEmail.js` | Emails the owner that episodes didn't go out |
| `backend/src/services/sendFailureEmail/sendFailureEmail.test.js` | Tests that email |
| `backend/src/services/isLate/isLate.js` | Tells whether a scheduled episode should have come already |
| `backend/src/services/isLate/isLate.test.js` | Tests that, also while a failed one waits for its next try |
| `backend/src/utils/dayThatFits/dayThatFits.js` | Turns the 31st into the last day of a shorter month |
| `backend/src/utils/dayThatFits/dayThatFits.test.js` | Tests that day, also in leap years |
| `backend/prisma/migrations/20261223060000_add_preferred_minute/migration.sql` | Adds the minutes to each digest's time |
| `backend/prisma/migrations/20261223070000_add_preferred_day/migration.sql` | Adds the day of the month for monthly digests |
| `backend/prisma/migrations/20261223080000_add_step_times/migration.sql` | Adds how long each step of an episode took |
| `backend/prisma/migrations/20261223090000_add_role/migration.sql` | Adds a role to each account, which is `user` unless changed by hand |
| `backend/prisma/migrations/20261224050000_add_period_start/migration.sql` | Adds the date a Pro billing period starts |
| `backend/prisma/migrations/20261225060000_add_show_style/migration.sql` | Adds a language, mood and hosts to each digest |
| `backend/src/services/episodesInProgress/episodesInProgress.js` | Remembers which episodes are being made and how far they are |
| `backend/src/services/episodesInProgress/episodesInProgress.test.js` | Tests the steps, and that a second one is refused |
| `backend/src/services/usualStepTimes/usualStepTimes.js` | Averages how long each step took lately |
| `backend/src/services/usualStepTimes/usualStepTimes.test.js` | Tests which episodes count |
| `backend/src/services/timeLeft/timeLeft.js` | Estimates how many seconds an episode still needs |
| `backend/src/services/timeLeft/timeLeft.test.js` | Tests that, also when a step runs late |
| `backend/src/services/isWaiting/isWaiting.js` | Tells whether an episode is due but hasn't started |
| `backend/src/services/isWaiting/isWaiting.test.js` | Tests that |
| `frontend/src/utils/timeToLook/timeToLook.ts` | Decides when an open page asks the server for news |
| `frontend/src/utils/timeToLook/timeToLook.test.js` | Tests that it asks when an episode is due and is quiet otherwise |
| `frontend/src/utils/waitForPro/waitForPro.ts` | Waits after a payment until Pro is on, for about 30 seconds |
| `frontend/src/utils/waitForPro/waitForPro.test.js` | Tests that wait, also when a request fails or they leave the page |
| `frontend/src/context/AuthContext.ts` | `useAuth`, which any page can ask who is logged in |
| `frontend/src/context/AuthProvider.tsx` | Logs people in and out, and keeps track of it for `useAuth` |
| `frontend/src/components/StartAtTop.tsx` | Opens every new page at its top, except when you go back, turn a page of the account book, or follow a link to a part of a page |
| `frontend/src/landing/Landing/Landing.tsx` | The landing page, put together from the pieces below |
| `frontend/src/landing/Landing/Landing.module.css` | The dark scrollbar and background, only while this page is open, and the fade-in |
| `frontend/src/landing/useCurtain/useCurtain.ts` | Keeps the page dark until the pictures you see first have loaded, 8 seconds at most |
| `frontend/src/landing/useCurtain/arrived/arrived.ts` | Waits until every picture has loaded |
| `frontend/src/landing/useCurtain/arrived/arrived.test.js` | Tests that it waits for the last one, for late ones, and not for broken ones |
| `frontend/src/landing/useWeight/useWeight.ts` | Makes the page glide to a stop, and tells the hanging things how far to swing |
| `frontend/src/landing/useWeight/swing/swing.ts` | How far a hanging thing swings when you scroll |
| `frontend/src/landing/useWeight/swing/swing.test.js` | Tests that it swings both ways, stops again and never goes past 4 degrees |
| `frontend/src/landing/Wall/Wall.tsx` | Its wall photo: wide on laptops, tall on phones, with the painted words as hidden text |
| `frontend/src/landing/Wall/Wall.module.css` | How big the photo gets in each window shape, and how things are placed on it |
| `frontend/src/landing/Wall/Wall.test.js` | Tests that the photos fit those shapes and stay under 1 MB |
| `frontend/src/landing/Wall/wall.webp` | The wide photo |
| `frontend/src/landing/Wall/wall-tall.webp` | The tall photo |
| `frontend/src/landing/Cat/Cat.tsx` | The looping video that makes the cat in the photo move |
| `frontend/src/landing/Cat/Cat.module.css` | Where the video sits, and how its edges fade into the photo |
| `frontend/src/landing/Cat/Cat.test.js` | Tests that the video fits its spot, has the right colours and stays under 2 MB |
| `frontend/src/landing/Cat/cat.mp4` | The video |
| `frontend/src/landing/Knob/Knob.tsx` | The knob on the wall that switches the radio on and off |
| `frontend/src/landing/Knob/Knob.module.css` | Where its parts sit, how the knob turns and how the lamp lights up |
| `frontend/src/landing/Knob/Knob.test.js` | Tests that a fingertip fits on small phones |
| `frontend/src/landing/Knob/knob.webp` | The knob, cut out so it can turn |
| `frontend/src/landing/Knob/lamp.jpg` | The lamp, glowing |
| `frontend/src/landing/Knob/box-on.jpg` | The whole box with its light on |
| `frontend/src/landing/Radio/Radio.tsx` | Plays the demo and moves the speaker with the voices |
| `frontend/src/landing/Radio/Radio.module.css` | Where the speaker sits |
| `frontend/src/landing/Radio/loudness/loudness.ts` | How loud the demo is at each moment |
| `frontend/src/landing/Radio/loudness/loudness.test.js` | Tests that this list is as long as the demo |
| `frontend/src/landing/Radio/show.mp3` | The demo, 47 seconds |
| `frontend/src/landing/Radio/click-off.mp3` | The click when it's switched off |
| `frontend/src/landing/Radio/speaker.jpg` | The speaker, cut out so it can move |
| `frontend/src/landing/Tag/Tag.tsx` | The "Press play" paper tag, which swings when the knob is pressed |
| `frontend/src/landing/Tag/Tag.module.css` | Where it hangs and how it sways |
| `frontend/src/landing/Tag/Tag.test.js` | Tests that it swings around the middle of the screw |
| `frontend/src/landing/Tag/tag.webp` | The tag, cut out |
| `frontend/src/landing/Tag/screw.webp` | The screw it hangs from |
| `frontend/src/landing/Menu/Menu.tsx` | The links in the photo: Pricing, Sign up and Log in, or Dashboard once you're logged in |
| `frontend/src/landing/Menu/Menu.module.css` | Where the links are and how they light up |
| `frontend/src/landing/Menu/Menu.test.js` | Tests that a fingertip fits on the links on phones |
| `frontend/src/landing/Menu/price.webp` | The price tag on the fish maw, cut out |
| `frontend/src/landing/Menu/signup.webp` | "Sign up", only the paint |
| `frontend/src/landing/Menu/login.webp` | "Log in", only the paint |
| `frontend/src/landing/Menu/dashboard.webp` | "Dashboard", only the paint |
| `frontend/src/landing/useFilm/useFilm.ts` | Plays a short film when you press Sign up, Log in or a bell on the price board: the camera turns to the old cat at her desk. Only on wide windows, and not for people who turn motion off |
| `frontend/src/landing/useFilm/useFilm.module.css` | How the film fades in over the page and out again |
| `frontend/src/landing/useFilm/useFilm.test.js` | Tests that the films have the right shape and colours and stay under 2 MB |
| `frontend/src/landing/useFilm/from-wall.mp4` | The film for Sign up, 1.3 seconds. It starts on the photo of the wall and ends on the photo of the sign-up page |
| `frontend/src/landing/useFilm/from-wall-to-log-in.mp4` | The same film for Log in, with the login page in her book |
| `frontend/src/landing/useFilm/from-board.mp4` | The film for the bells, just as long. It starts on the price board and ends on the same photo |
| `frontend/src/landing/useFilm/place/place.ts` | Where the film lies in the window at each moment |
| `frontend/src/landing/useFilm/place/place.test.js` | Tests that it starts and ends exactly on the photos, and fills the window in between |
| `frontend/src/landing/Awning/Awning.tsx` | What's between the wall and the price board: a concrete edge with wires, and a canvas awning |
| `frontend/src/landing/Awning/Awning.module.css` | How the canvas moves in the wind and when you scroll |
| `frontend/src/landing/Awning/Awning.test.js` | Tests that the canvas always covers the join and never the board |
| `frontend/src/landing/Awning/slab.webp`, `canvas.webp` | The concrete edge, and the canvas cut out with its shadow |
| `frontend/src/landing/Prices/Prices.tsx` | The price board under the wall, with a bell for each plan |
| `frontend/src/landing/Prices/Prices.module.css` | How big the board is and where the plans and bells are |
| `frontend/src/landing/Prices/Prices.test.js` | Tests that the plans don't overlap and each bell is in its own plan |
| `frontend/src/landing/Prices/board.webp`, `board-tall.webp` | The board, for wide windows and for phones |
| `frontend/src/landing/Prices/bell-*.webp` | The two bells, cut out of both boards |
| `frontend/src/landing/Bell/Bell.tsx` | A bus bell that rings first and then opens its page |
| `frontend/src/landing/Bell/Bell.module.css` | How the bell glows and sinks in |
| `frontend/src/landing/Bell/ding.mp3` | The ding, already quiet because iPhones ignore volume set by a page |
| `frontend/src/landing/Sun/Sun.tsx` | Sun through leaves that follows the mouse |
| `frontend/src/landing/Sun/Sun.module.css` | How bright the sun is; phones and people who turn motion off don't get it |
| `frontend/src/landing/Sun/leaves.webp` | Where the sun comes through the leaves |
| `frontend/src/landing/Sun/follow/follow.ts` | How something trails behind the mouse |
| `frontend/src/landing/Sun/follow/follow.test.js` | Tests that it arrives in a third of a second and never goes past |
| `frontend/src/book/Book/Book.tsx` | The shop's account book, which stays open while you go between the login and sign-up pages in it |
| `frontend/src/book/Book/Book.module.css` | How big its photo gets in each window shape, and how things are placed on it |
| `frontend/src/book/usePageTurn/usePageTurn.ts` | Turns the page when you go from one to the other, in about a second. People who turn motion off don't get it |
| `frontend/src/book/prepareTurn/prepareTurn.ts` | Cuts the page out of the photo and draws it at any moment of the turn |
| `frontend/src/book/prepareTurn/paper/paper.ts` | Where the paper and the cat's paw are on each photo |
| `frontend/src/book/prepareTurn/paper/paper.test.js` | Tests that these outlines fit the photos |
| `frontend/src/book/prepareTurn/bend/bend.ts` | How the paper bends while it turns |
| `frontend/src/book/prepareTurn/bend/bend.test.js` | Tests that it starts flat, lifts at the corner first and never goes into the book |
| `frontend/src/book/prepareTurn/light/light.ts` | How the camera's flash lights the page, and the shadow it throws on the one below |
| `frontend/src/book/prepareTurn/light/light.test.js` | Tests that a flat page is as bright as the photo and a standing one throws a shadow |
| `frontend/src/book/prepareTurn/cutOut/cutOut.ts` | Cuts a piece out of a photo along its outline |
| `frontend/src/book/prepareTurn/writing/writing.ts` | Copies what people typed onto the page, so it turns away with it |
| `frontend/src/book/prepareTurn/paint/paint.ts` | Draws all of it with the graphics card |
| `frontend/src/book/BookForm/BookForm.tsx` | What both pages have: real boxes, a seal and two stamps on top of the painted ones |
| `frontend/src/book/BookForm/BookForm.module.css` | Where each of them is on the wide and the tall photo, and how it answers to a press |
| `frontend/src/book/BookForm/BookForm.test.js` | Tests on both pages that nothing overlaps, the photos stay under 1 MB and a thumb fits on phones |
| `frontend/src/book/BookForm/show.webp`, `hide.webp` | The two handwritten words on the button in the password box |
| `frontend/src/book/SignUp/SignUp.tsx` | The sign-up page, with the name box |
| `frontend/src/book/SignUp/SignUp.module.css` | Where its own things are |
| `frontend/src/book/SignUp/book.webp`, `book-square.webp`, `book-tall.webp` | Its photo, for wide windows, upright tablets and phones |
| `frontend/src/book/LogIn/LogIn.tsx` | The login page, which also says why a Google or GitHub login didn't work |
| `frontend/src/book/LogIn/LogIn.module.css` | Where its own things are |
| `frontend/src/book/LogIn/book.webp`, `book-square.webp`, `book-tall.webp` | Its photo, for wide windows, upright tablets and phones |
| `frontend/src/book/pages/pages.ts` | The two pages of the account book: their addresses, photos and descriptions |
| `frontend/src/table/Table/Table.tsx` | The marble table you come to when you're logged in, put together from the pieces below. A paper you pick up lies on top of it |
| `frontend/src/table/Table/Table.module.css` | Its colours, the curtain, and what lies around the photo in a very wide or squarish window |
| `frontend/src/table/Table/table.webp`, `table-tall.webp` | Its photo, for wide windows and for phones |
| `frontend/src/table/places/places.ts` | Where every paper lies in the two photos |
| `frontend/src/table/places/places.test.js` | Tests that everything you can read is in the part that's never cut off, and that the photos stay under 1 MB |
| `frontend/src/table/fit/fit.ts` | Which photo suits a window, and how it lies in it |
| `frontend/src/table/fit/fit.test.js` | Tests in 16 window sizes that nothing you need is cut off |
| `frontend/src/table/useFit/useFit.ts` | Keeps the photo fitted when the window changes |
| `frontend/src/table/SceneContext/SceneContext.ts` | Which photo is showing and how big it is, for everything on the table |
| `frontend/src/table/TableContext/TableContext.ts` | What the table and its papers share: the shows, the plan, the chat and the player |
| `frontend/src/table/useReady/useReady.ts` | Waits for the handwriting, the pictures and the shows, so nothing pops up one by one |
| `frontend/src/table/spot/spot.ts` | Turns a place in the photo into pixels of the screen |
| `frontend/src/table/spot/spot.test.js` | Tests that |
| `frontend/src/table/lay/lay.ts` | Lays flat writing onto the four corners of a paper in the photo |
| `frontend/src/table/lay/lay.test.js` | Tests that each corner ends up in the right place |
| `frontend/src/table/Sheet/Sheet.tsx` | What's written on a paper that lies on the table |
| `frontend/src/table/CutOut/CutOut.tsx` | Something in the photo that isn't always there, or that moves |
| `frontend/src/table/Hand/Hand.tsx` | Handwriting, with the plain text for screen readers |
| `frontend/src/table/Hand/Hand.module.css` | The pen, the pencil and the lines drawn under words |
| `frontend/src/table/Hand/ink/ink.ts` | Makes every letter lean and hop a little, so no two are the same |
| `frontend/src/table/Hand/ink/ink.test.js` | Tests that a text looks the same every time, also in Thai |
| `frontend/src/table/Hand/cutShort/cutShort.ts` | Cuts a text that is too long for its paper |
| `frontend/src/table/Hand/cutShort/cutShort.test.js` | Tests that it cuts between words |
| `frontend/src/table/Hand/useLines/useLines.ts` | Measures how much of a text fits |
| `frontend/src/table/Pens/Pens.tsx` | Makes a font look like a ballpoint pen or a real pencil |
| `frontend/src/table/Tool/Tool.tsx` | A button on a paper: a small drawing with a word under it |
| `frontend/src/table/Tool/drawings.ts` | Those drawings |
| `frontend/src/table/PlayMark/PlayMark.tsx` | The triangle or square in front of "Listen" and "Stop" |
| `frontend/src/table/Bills/Bills.tsx` | The bills on the table, one for each show, or a row you swipe on a phone |
| `frontend/src/table/Bill/Bill.tsx` | One of them |
| `frontend/src/table/Bill/bill-*.webp` | The papers, cut out of both photos |
| `frontend/src/table/MoreShows/MoreShows.tsx` | The third bill, which lists the other shows when there are more than three |
| `frontend/src/table/Telephone/Telephone.tsx` | The telephone that plays the newest episode and stops it |
| `frontend/src/table/Telephone/Dial/Dial.tsx` | The card in the middle of its dial |
| `frontend/src/table/Telephone/handset.webp`, `handset-tall.webp` | The handset, cut out so it can shake |
| `frontend/src/table/useRing/useRing.ts` | Shakes the handset when there's an episode they haven't heard |
| `frontend/src/table/Teapot/Teapot.tsx` | The teapot with the yellow badge, which opens the chat |
| `frontend/src/table/Teapot/steam.webp` | Its steam |
| `frontend/src/table/OrderBook/OrderBook.tsx` | The order book: a new show on its page, your account on its cover |
| `frontend/src/table/Slip/Slip.tsx` | The note under the telephone when something needs you |
| `frontend/src/table/Slip/slip.webp`, `slip-tall.webp` | Its paper, cut out of both photos |
| `frontend/src/table/Slip/pickNote/pickNote.ts` | Picks what it says |
| `frontend/src/table/Slip/pickNote/pickNote.test.js` | Tests which note comes first |
| `frontend/src/table/useShows/useShows.ts` | Someone's shows, and what happens to them while the table is open |
| `frontend/src/table/useShow/useShow.ts` | The show in the address of a paper |
| `frontend/src/table/usePlan/usePlan.ts` | Someone's plan and how much of this month is left |
| `frontend/src/table/useTalk/useTalk.ts` | The chat you're having, and the ones before. The answer keeps coming when you put its paper back |
| `frontend/src/table/usePlayer/usePlayer.ts` | Plays one thing at a time, also while you look at other papers |
| `frontend/src/table/useClock/useClock.ts` | How many seconds have played |
| `frontend/src/table/nextEpisode/nextEpisode.ts` | The line that says when the next episode comes |
| `frontend/src/table/nextEpisode/nextEpisode.test.js` | Tests that line, also when a show is paused or waits for a confirmed email |
| `frontend/src/table/howFar/howFar.ts` | Says how far an episode is while it's being made |
| `frontend/src/table/howFar/howFar.test.js` | Tests those words |
| `frontend/src/table/justFailed/justFailed.ts` | Notices an episode that stopped halfway |
| `frontend/src/table/justFailed/justFailed.test.js` | Tests that a paused show isn't mistaken for one |
| `frontend/src/table/episodes/episodes.ts` | Finds the newest episode of all shows |
| `frontend/src/table/episodes/episodes.test.js` | Tests that |
| `frontend/src/table/when/when.ts` | Writes days and times, like "tomorrow, 07:00" |
| `frontend/src/table/when/when.test.js` | Tests them, also around New Year |
| `frontend/src/table/minutes/minutes.ts` | Writes 65 seconds as "1:05" |
| `frontend/src/table/minutes/minutes.test.js` | Tests that |
| `frontend/src/table/usage/usage.ts` | How much of this month is used, and how much is kept for coming episodes |
| `frontend/src/table/usage/usage.test.js` | Tests that, and that it never goes over 100% |
| `frontend/src/table/pickedUp/pickedUp.ts` | Counts the papers you picked up, so putting one back is the same as pressing Back |
| `frontend/src/table/pickedUp/pickedUp.test.js` | Tests that, also when you came straight to a paper from an email |
| `frontend/src/table/usePapers/usePapers.ts` | Picks papers up and puts them back |
| `frontend/src/table/PaperLink/PaperLink.tsx` | A link that picks one up |
| `frontend/src/table/whereItLies/whereItLies.ts` | Finds where a paper lies on the screen, and how it's turned |
| `frontend/src/table/InHand/InHand.tsx` | The papers in your hand, with the table darker behind them |
| `frontend/src/table/InHand/useSheets/useSheets.ts` | Keeps the paper before this one until it has faded away |
| `frontend/src/table/InHand/turn/turn.ts` | Decides which paper lies on top and which ones are leaving |
| `frontend/src/table/InHand/turn/turn.test.js` | Tests that, also when you change your mind halfway |
| `frontend/src/table/Paper/Paper.tsx` | A paper you hold. The X and a press next to it put it back |
| `frontend/src/table/Paper/paper.webp` | Its paper |
| `frontend/src/table/Paper/usePickUp/usePickUp.ts` | Brings it from the table to your hand |
| `frontend/src/table/Paper/layOn/layOn.ts` | Works out how it lies exactly on its place on the table, where it starts |
| `frontend/src/table/Paper/layOn/layOn.test.js` | Tests that, also for long, scrolled and turned papers |
| `frontend/src/table/Paper/useGrow/useGrow.ts` | Makes it longer, without a jump, when the writing needs more room |
| `frontend/src/table/Paper/useKeys/useKeys.ts` | Escape puts it back, and Tab stays on it |
| `frontend/src/table/TitleId/TitleId.ts` | Tells screen readers which title belongs to which paper |
| `frontend/src/table/Lines/Lines.tsx` | What papers are written with: titles, paragraphs, facts and what went wrong |
| `frontend/src/table/Form/Form.tsx` | What forms are made of: lines to write on and boxes to tick |
| `frontend/src/table/Sure/Sure.tsx` | Asks before something is gone for good |
| `frontend/src/table/PlayRow/PlayRow.tsx` | "Listen", with a line that shows how far it is |
| `frontend/src/table/Bar/Bar.tsx` | That line. Press it anywhere to go to that part |
| `frontend/src/table/Clock/Clock.tsx` | The time next to it |
| `frontend/src/table/usePages/usePages.ts` | Splits a long list into pages |
| `frontend/src/table/papers/ShowPaper/ShowPaper.tsx` | One show: its newest episode, and what you can do with it |
| `frontend/src/table/papers/EpisodesPaper/EpisodesPaper.tsx` | Every episode of one show |
| `frontend/src/table/papers/EpisodesPaper/EpisodeList/EpisodeList.tsx` | The list, page by page |
| `frontend/src/table/papers/EpisodesPaper/Episode/Episode.tsx` | One line of it |
| `frontend/src/table/papers/EpisodesPaper/EpisodeSpace/EpisodeSpace.tsx` | Keeps room for the list while it's loading |
| `frontend/src/table/papers/EpisodesPaper/perPage.ts` | How many episodes fit on a page |
| `frontend/src/table/papers/AllShowsPaper/AllShowsPaper.tsx` | The names of all shows, for people with more than fit on the table |
| `frontend/src/table/papers/OrderPaper/OrderPaper.tsx` | Orders a new show |
| `frontend/src/table/papers/ChangePaper/ChangePaper.tsx` | Changes a show you already have |
| `frontend/src/table/papers/ShowForm/ShowForm.tsx` | The form on both of those papers |
| `frontend/src/table/papers/wholeSheet.module.css` | Keeps the two papers below the same size, so asking only changes what's on them |
| `frontend/src/table/papers/AskPaper/AskPaper.tsx` | Ask something, or go on with an earlier chat |
| `frontend/src/table/papers/AskPaper/talkName/talkName.ts` | What an earlier chat is called |
| `frontend/src/table/papers/AskPaper/talkName/talkName.test.js` | Tests that, also for old ones without a name |
| `frontend/src/table/papers/ChatPaper/ChatPaper.tsx` | One chat |
| `frontend/src/table/papers/ChatPaper/Said/Said.tsx` | One question or answer in it, with its audio clip |
| `frontend/src/table/papers/ChatPaper/splitAnswer/splitAnswer.ts` | Reads the bold words and links in an answer |
| `frontend/src/table/papers/ChatPaper/splitAnswer/splitAnswer.test.js` | Tests that only web addresses become links |
| `frontend/src/table/papers/AccountPaper/AccountPaper.tsx` | Who you are, your plan and logging out |
| `frontend/src/table/papers/AccountPaper/Plan/Plan.tsx` | Your plan, what's left of this month, and the way to the payment page |
| `frontend/src/table/papers/NamePaper/NamePaper.tsx` | Changes your name |
| `frontend/src/table/papers/DeletePaper/DeletePaper.tsx` | Erases your account, once you've typed your email |
| `frontend/src/table/papers/NoShow/NoShow.tsx` | What a paper says when its show isn't there |

## Known gaps

- The automated tests check one small function each. The pages have none, and neither does the whole path from signing up to getting an episode by email.

## Credits

The handwriting in the account book is real. Its letters come from the [CSAFE Handwriting Database](https://doi.org/10.25380/iastate.10062203.v2) by Amy Crawford, Anyesha Ray, Alicia Carriquiry, James Kruse and Marc Peterson, Iowa State University, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I cut them out, put them together into new words and coloured them blue.

The handwriting on the table is a font, [Charm](https://github.com/cadsondemak/charm) by Cadson Demak, under the SIL Open Font License. `Pens.tsx` and `ink.ts` make it look written by hand.

## About

Built by Techin Chompooborisuth (Boom), a final-year Information and Communication Engineering student at Chulalongkorn University.

[techinboom.com](https://techinboom.com) · [LinkedIn](https://www.linkedin.com/in/techin-chompooborisuth-396b19268)
