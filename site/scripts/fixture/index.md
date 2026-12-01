---
title: "Fixture: no code runs"
kind: lesson
---

import {thing} from 'evilimportleak'

export const leaked = 'EXPORTLEAK'

# Fixture page

An expression: {'EXPRLEAK'}.

<script>alert('SCRIPTLEAK')</script>

<img src="x.png" onError={() => alert('ONERRORLEAK')} />

<details open={console.log('OPENLEAK')}>
<summary>Deep dive: Does the fixture keep its box?</summary>

The deep dive text stays.

</details>

A [bad link](javascript:alert('JSLINKLEAK')) and a [good link](other.md#part).

> [!NOTE]
> The note text stays.

## Part
