<!-- lint warnings were far too broad for this file, since its partially HTML for presentation purposes. -->
<!-- markdownlint-disable -->
![Hoot Draft](/images/logo_xlarge.png?raw=true "Hoot Draft")

[![CodeScene Hotspot Code Health](https://codescene.io/projects/87757/status-badges/hotspot-code-health?component-name=Hootdraft)](https://codescene.io/projects/87757/architecture/biomarkers?component=Hootdraft)
[![CodeScene Average Code Health](https://codescene.io/projects/87757/status-badges/average-code-health?component-name=Hootdraft)](https://codescene.io/projects/87757/architecture/biomarkers?component=Hootdraft)
[![CodeScene System Mastery](https://codescene.io/projects/87757/status-badges/system-mastery)](https://codescene.io/projects/87757)
[![Scrutinizer Code Quality](https://scrutinizer-ci.com/g/mattheworres/hootdraft/badges/quality-score.png?b=develop)](https://scrutinizer-ci.com/g/mattheworres/hootdraft/?branch=develop)
[![Join the chat at https://gitter.im/mattheworres/phpdraft](https://badges.gitter.im/mattheworres/phpdraft.svg)](https://gitter.im/mattheworres/phpdraft?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge&utm_content=badge)
[![License: GPL v3](https://img.shields.io/badge/License-GPL%20v3-blue.svg)](http://www.gnu.org/licenses/gpl-3.0)

Hoot Draft makes running drafts for fantasy sports **a real hoot**! (dad jokes sold separately)

<br />

<img align="left" alt="The color coded draft board with each pick being shown with a unique color background according to the player's position" src="/images/github/draft_board.png?raw=true" />
<br /><br /><br /><br />
<b>Large color-coded draft board updates live during the draft and is made with large screens and projectors in mind!</b>
<br /><br /><br /><br /><br /><br /><br />


<img align="right" alt="The pick entry screen with LeBron James appearing in the dropdown after L E B R was typed in" src="/images/github/pick_entry.png?raw=true" />
<br /><br />
<b>Player autocomplete - don't waste time spelling names or picking teams and positions. Select a suggestion and get on with it!</b>
<br /><br /><br /><br /><br />

<img align="left" alt="The depth chart screen showing a fantasy team with each roster spot per row, the players assigned to that spot as well as green color coding suggesting all positions have been filled" src="/images/github/depth_charts.png?raw=true" />
<br /><br /><br /><br />
<b>Drag and drop depth charts for each team helps managers answer <em>"What does my team need?"</em> in a pinch!</b>
<br /><br /><br /><br /><br /><br /><br /><br />

<img align="right" alt="A flip clock-style timer showing 3 minutes 31 seconds counting down" src="/images/github/pick_timer.png?raw=true" />
<br />
<b>Every league has "that one" manager who spends way too much time choosing a kicker (<em>come on, Kevin!</em>) Keep it fair with customizable pick timers!</b>
<br /><br /><br /><br /><br />

<img align="left" alt="The trade entry screen showing two teams selected and one asset selected for each" src="/images/github/trade_entry.png?raw=true" />
<br /><br /><br />
<b>Managers can wheel and deal their picks and their unselected future picks at any point while the draft is still ongoing!</b>
<br /><br /><br /><br /><br />

### Thats cool! What else does it do?
- Support for: NFL (normal *and* extended rosters) NBA, MLB, NHL, and Super 15 (Rugby) sports!
- Real time updates across all devices
- Responsive design to enable mobile device support
- Google Chromecast support

### Ah crud, I don't know how to run a web server or anything like that!
I was thinking you'd say that...

### No problem! Sign up for a free commissioner account on [hootdraft.com](https://hootdraft.com) and get drafting today! :-)

<br />

## Minimum Server Requirements
- PHP 8.5.12+ installed (with the `pdo_mysql`, `ctype` and `iconv` extensions). **Note:** the API is mid-rewrite to Symfony; see PHP8Rewrite.md
- MariaDB 12.3 (what the developer box runs), or MySQL 8.4 or 9. See docs/adr/0002-supported-databases.md
- nginx 1.25.1+ (see `EXAMPLE_nginx`). Apache and IIS are not supported.
- SMTP mail account (for user registration/password resets)
- Google reCAPTCHA 2 site key (public and private - used to verify new user registration)
- OPTIONAL (but recommended): SSL certificate installed for your domain (for enhanced user privacy/security)

## Installing Hoot Draft

See [Installation instructions](https://github.com/mattheworres/hootdraft/wiki/Installing-PHP-Draft) for detailed installation instructions.

To run HootDraft on your machine for development, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Feature Requests

Check out our [FeatHub](http://feathub.com/mattheworres/phpdraft) page some possible future features, or sign in with your **Github** to add your own:

[![Feature Requests](http://feathub.com/mattheworres/phpdraft?format=svg)](http://feathub.com/mattheworres/phpdraft)

Or, just hit me up on [Twitter](https://twitter.com/mattheworres) and let me know what you have in mind!

## Bugs

Check out the [Issues](https://github.com/mattheworres/hootdraft/issues) tab on the Github project. Search the issues (open and closed) for some help, or enter a new issue!

You can also enter the project's [Gitter](https://gitter.im/mattheworres/phpdraft) chat room for help from me or other Hoot Draft users!

You can also hit me up on [Twitter](https://twitter.com/mattheworres) if you're having trouble. No promises on the return time.

## Contributing & custom development

See the [Developing wiki page](https://github.com/mattheworres/hootdraft/wiki/Developing) if you are interested in developing or making custom changes to your Hoot Draft.

If you come up with something that others may find worthwhile - please fork this repository and submit a pull request. I provide this code (and the hundreds of hours of my personal time I've poured into the project) free of charge under an open source license without any expectation of payment or even gratitude. I do it to help a few folks out, and to return the favor I ask that you help pass it on :)

## Changelog

See the [Changelog](https://github.com/mattheworres/hootdraft/wiki/Changelog) for the most up to date version info.

## Creators

**Matthew Orres**

  - [Twitter](https://twitter.com/mattheworres)
  - [Github](https://github.com/mattheworres)
  - [Bitbucket](https://bitbucket.org/mattheworres/)
  - [MatthewOrres.com](http://www.mattheworres.com)

## Contributors

**Ross Larson**

**Jamie Orres**

**Justin Pyvis**

**Ryan Scarbery**

**Jeff Machusko**

## Copyright and license

Code and documentation copyright 2010-2019 Matthew Orres. Code released under the GNU v3 license.
<!-- markdownlint-enable -->
