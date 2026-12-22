# Making a release

The three libraries and the web page are released together, from one version
tag. The tag is made on Gitea; the mirror takes it to GitHub, and GitHub's
[release workflow](../.github/workflows/release.yml) does the rest:

1. It checks that the tag matches the packages (`tools/check_release.py`),
   then builds and tests all three.
2. It publishes to NuGet and PyPI, and **stages** the npm package.
3. It puts the web page on GitHub Pages.

Between releases, the page alone can be put up by running the *Web page*
workflow by hand on GitHub.

No registry password or token is stored. Each registry is told to trust that
workflow in that repository, which is called trusted publishing.

## Set up once

Only Alistair can do these, since they need the accounts.

**The mirror.** Its GitHub token must be allowed to change workflows: the
`workflow` scope for a classic token, or *Workflows: write* for a fine-grained
one. Without it, GitHub refuses the push and the mirror stops. **Done:**
the present token has it, as the first push of these workflows showed on
2026-12-22.

**GitHub**, in the repository's settings:

- *Pages*: set the source to *GitHub Actions*.
- *Environments*, `github-pages`: allow deployments from tags matching `v*`,
  as well as from `master`.
- *Environments*, new, `release`: allow only tags matching `v*`. Making
  yourself a required reviewer means that nothing is published until you say so.
- *Secrets and variables*, *Actions*, *Variables*: `NUGET_USER`, your
  nuget.org user name. It is not an e-mail address.

**PyPI**, *Publishing*: add a pending publisher.

| Field | Value |
|---|---|
| Project name | `empire-time` |
| Owner | `arkane-systems` |
| Repository | `empire-time` |
| Workflow | `release.yml` |
| Environment | `release` |

This does not reserve the name. That happens with the first release.

**NuGet**, *Trusted Publishing*: add a policy with the same owner, repository,
workflow and environment. Its scope must allow new packages.

**npm** is the awkward one, because it will only trust a workflow for a package
that already exists. So the first version is staged by hand:

1. Make a pre-release package, such as `1.0.0-rc.0`, with `npm pack`. Signed in
   to npm, stage it from your own machine:
   `npm stage publish ./<package>.tgz --access public --tag next`. This makes the
   package, with a public placeholder version. Do not approve what you staged.
2. In the package's settings on npmjs.com, *Trusted publishing*, choose GitHub
   Actions and give the same owner, repository, workflow and environment.
   Staging is always allowed, and nothing more is needed.
3. Make the release **within two days**, or npm forgets the setting.

## Each release

1. On a branch, change the version in the four files that
   `python tools/check_release.py` reads, then run `npm install` and, in
   `libs/python`, `uv lock`. For the first release, also take out what
   `python tools/check_release.py v1.0.0` complains of.
2. Merge it through a pull request, as usual.
3. Tag the merge commit on `master` as `v1.0.0`, and push the tag to Gitea.
   Push one tag at a time: GitHub ignores tags that arrive more than three at
   once.
4. On GitHub, approve the `release` environment when it asks.
5. On npmjs.com, *Staged Packages*, approve the new version with your second
   factor.

If one registry fails, run only that job again. A version that has been
published can never be replaced: put right what was wrong and release the next
one.
