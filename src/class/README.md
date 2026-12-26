# Classes and families

A trainer makes a class, learners join with a link or a code, practise at home and decide themselves what
they show. A family or friends do the same without a trainer and go through one emergency together around
one laptop. This is the only part of the site that needs a server and a place to keep something.

| Part | What it does |
| --- | --- |
| `server/` | Makes, keeps and deletes classes. The head of `groups.ts` says who may know and do what |
| `server/store.ts` | The place where classes are kept: a folder on this computer, or Upstash Redis |
| `server/guard.ts` | Limits, and what a request may look like |
| `sell/`, `make/`, `lead/` | The trainer: the page that explains it, making a class, looking after it |
| `door/` | The learner: joining, the own page, another device, leaving |
| `together/` | The family, and the emergency around one laptop |

## On this computer

Nothing has to be set. Classes are files in the folder `.data`, which Git ignores. Delete the folder and all
classes are gone.

## On Vercel

A published site needs a database, because a file written there does not last. The free plan of Upstash
Redis is enough for a long time. This is done once.

### 1. See where the site runs

1. Open the project on vercel.com, then **Settings** and **Functions**.
2. Look at **Function Regions**. A new project says Washington, D.C. (`iad1`). For people in Vietnam choose
   Singapore. Remember the region: the database should be in the same one, or each click takes longer.

### 2. Let the site know that it runs on Vercel

1. Open **Environment Variables** in the project.
2. The box **Enable access to System Environment Variables** has to be ticked.

Without it the site takes itself for a program on a normal computer. It then looks for a folder that is not
there, and it cannot tell visitors apart to slow down somebody who guesses codes.

### 3. Make the database

1. Open **Integrations** in the sidebar of the Vercel dashboard, then **Browse Marketplace**.
2. Look for **Upstash**, open it and press **Install**.
3. When it asks about an account, let Vercel make a new one, unless you have an Upstash account already.
4. Choose **Redis**, the region from step 1 and the plan **Free**.
5. Give it a name, for example `handfirst-classes`, and press **Create**.

### 4. Connect it to the site

1. Open the new database (**Storage** in the sidebar), then **Projects** and **Connect Project**.
2. Choose this project and the environment **Production**. If you also tick Preview, trials on preview links
   write into the same database as real classes.
3. Leave **Connection Name** empty. A name would be put in front of the variables, and the site would not
   find them.
4. Press **Connect**.

Vercel now writes the variables by itself. The site reads two of them, `KV_REST_API_URL` and
`KV_REST_API_TOKEN`. Nothing has to be copied. The token opens the whole database: never put it into Git, a
message or a picture of the screen.

### 5. Give the daily question its secret

Once a day Vercel makes the site ask the database for one record. Without that, a database that nobody uses
for a while is deleted (see "What to watch"). A secret keeps everybody else from calling that address.

1. Let a password generator make 32 letters and digits, without spaces or other signs.
2. Open **Environment Variables** in the project and add one with the name `CRON_SECRET` and that password as
   its value, only for **Production**.
3. Do not write the password down anywhere else. Nobody has to know it, and a new one can be made at any time.

The time is set in `vercel.json`: some moment between 3 and 4 o'clock UTC. The free plan of Vercel allows one
run a day.

### 6. Publish again

A site that is already published does not get new variables. Make a new deployment: **Deployments**, the
three dots beside the newest one, **Redeploy**.

### 7. Try it

1. Open `/trainers/new` on the published site and make a class.
2. Open the link for learners on a phone and join with any name.
3. The name appears on the trainer's page within ten seconds.
4. Delete the class at the bottom of the trainer's page.
5. On the next day open **Observability**, **Schedules** and **Cron Jobs** in the project, then **View Logs**. The
   run has to show the status 204. Look again now and then: 401 means that the secret is missing or that the
   site was not published again after step 5, and 503 that the database did not answer.

## Without a database

Lessons, practices, the call, the game and the emergency around one laptop work as always, because they
need no server. Only making and opening a class or a family group does not work: the page says "Classes
cannot be kept here", and the answer has the status 503.

The log of the function names the reason, in **Logs** of the project:

| In the log | What to do |
| --- | --- |
| `HANDFIRST_STORE is redis, but its address or its token is missing` | Steps 4 and 6. Look whether the variables have a name in front |
| `A file on the disk does not last on Vercel` | `HANDFIRST_STORE` is set to `file` in the project. Delete it |
| `ENOENT`, `EROFS` or `mkdir` | Step 2: the box is not ticked |
| `The store answered 401` | The token was changed at Upstash. Disconnect the database, connect it again, step 6 |

## What to watch

- **A database that nobody uses is deleted.** Upstash's terms allow that after one week without a request on
  the free plan and after three months on a paid one. Its help page says that a free one goes after about 30
  days, with e-mails after 15 and 22 days, and that a backup stays in the Upstash console. The daily question
  of step 5 is a request. Read such an e-mail all the same: it means that the question does not arrive.
- **For classes that people rely on, take a paid plan.** The terms allow access by scripts, but not to "get
  around our limits", and they do not say whether one question a day counts as that. Upstash itself advises a
  paid plan for a database that has to stay. Its support can say whether the free one is all right.
- **The free plan has 500,000 commands a month.** A class of 25 people who all join and show one practice
  costs about 310. The page of a trainer costs about 450 an hour, but only while somebody looks at it. When
  the month is used up, classes do not open until the next one. Nothing is charged by itself.
- **Every class deletes itself** twelve months after its day, a family twelve months after its last practice.

These numbers are from the pages of Vercel and Upstash in December 2026. Both change their plans and their
buttons.

## Settings

On Vercel only `CRON_SECRET` is set by hand. They are also in `.env.example`.

| Name | What it does |
| --- | --- |
| `HANDFIRST_STORE` | `file` or `redis`. Without it: `redis` on Vercel, `file` everywhere else |
| `HANDFIRST_DATA` | The folder for `file`. Without it: `.data` |
| `CRON_SECRET` | The secret of the daily question (step 5). Without it that question is refused |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | The database. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work as well |

## Not tried yet

The connection to a real Upstash database, the site on Vercel, and the daily run. The commands were tried against a stand-in
that runs the same scripts on this computer.
