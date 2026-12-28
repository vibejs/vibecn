---
'@usevibejs/vibecn': minor
---

`LoginForm` needs its `submit` callback: without one it accepted a valid email and password and did nothing. Its messages are props now (`emailError`, `passwordError`, `submitError`), so an app can translate them. `add login-form` no longer asks for `@usevibejs/auth`, which the component does not import.
