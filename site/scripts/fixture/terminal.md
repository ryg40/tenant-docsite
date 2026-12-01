---
title: "Fixture: terminal and player"
kind: lesson
---

# Terminal fixture

```terminal title="TERMTITLE <script>alert('TERMTITLELEAK')</script>"
$ echo [green]ok[/]
[bold red]TERMSTYLED[/] <script>alert('TERMSCRIPTLEAK')</script>
import {x} from 'TERMIMPORTLEAK'
{alert('TERMEXPRLEAK')}
[a link](javascript:alert('TERMJSLEAK'))
```

<script>alert('NEARSCRIPTLEAK')</script>

[Recording: demo](casts/demo.cast)

```terminal title="Transcript"
$ echo demo
demo
```

[A script link near the player](javascript:alert('CASTJSLEAK'))

[A cast outside the folder](../outside.cast) and [another file type](casts/demo.txt).
