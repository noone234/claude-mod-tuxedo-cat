# Tuxedo Cat

A Claude Code mod: a small black-and-white tuxedo cat that sits on one row above your prompt.

![Domino idle, watching a tool, napping, purring and eating](assets/preview.svg)

- Blinks and swishes its tail while idle
- Watches tools run, eyes darting (`< w <` / `> w >`)
- Naps after two minutes of quiet (`- w -  zZ`) and wakes when you send a prompt
- Purrs when petted (`^ w ^ ♥`) and crunches treats (`> w <`); pet and treat counts persist across sessions

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install tuxedo-cat --marketplace noone234/claude-mod-tuxedo-cat
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install tuxedo-cat --marketplace noone234/claude-mod-tuxedo-cat
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `noone234/claude-mod-tuxedo-cat`, then Add plugin.

## Use

| Command | Does |
| --- | --- |
| `/cat` | Pet the cat (or bring it back if hidden) |
| `/cat treat` | Give a treat |
| `/cat name <name>` | Rename the cat (default: Domino) |
| `/cat hide` / `/cat show` | Hide or show the cat |

With the band focused (ctrl+x tab), `p`, `t` and `h` press Pet, Treat and Hide.

## License

MIT
