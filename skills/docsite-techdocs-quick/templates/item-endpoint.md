---
title: "[METHOD] [path]"
kind: endpoint
sources: ["[route file]", "[API spec]"]
updated: "[commit or version]"
---

# `[METHOD] [path]`

`[METHOD] [path]` [verb phrase: what it does].

```http
[METHOD] [path] HTTP/1.1
```

## Reference

### `[METHOD] [path]`

#### Parameters

- `[name]` (path): [meaning].
- `[name]` (query): **optional.** [meaning]. Default: `[default]`.
- `[field]` (body): [type]. [meaning].

#### Headers

- `[Header]`: [meaning].

#### Responses

| Status | Body | Meaning |
| --- | --- | --- |
| `200` | [shape] | [meaning] |

#### Caveats

- [Auth, rate limit, idempotency.]

## Usage

### [Doing task A]

[Lead-in sentence:]

```sh
curl -X [METHOD] "[base]/[path]"
```

[One sentence: the response.]

## Troubleshooting

### I get `[status]` with "[message]"

[Cause. Fix.]
