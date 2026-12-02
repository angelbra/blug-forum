# Blug Forum

REST-backend med Spring Boot, sessionsautentisering och PostgreSQL. 

- [Windows-start, tester, API, behörigheter, CSRF, provisionering och backup](docs/fortsattningsguide.md)
- [Individuell säkerhets- och integritetsanalys](docs/individuell-analys-sakerhet-integritet.md)

Testad utveckling integreras i `release` via separata feature-brancher.

Local account testing with readable passwords:

```powershell
.\gradlew.bat bootRun --args='--spring.profiles.active=test-accounts'
```

Open http://localhost:8080/login. In this mode the registration form suggests
`test-password` and new or changed passwords are stored as readable text in
`users.password`. You can still choose another password. New accounts keep the
normal USER role. This mode listens only on 127.0.0.1.

Existing BCrypt hashes cannot be converted back to their original passwords;
existing accounts can still sign in using their original password in this mode.
Use disposable test accounts and passwords. Start without `test-accounts` to
return to BCrypt storage. Plaintext test accounts need a password reset to sign
in outside this mode.

To inspect accounts in PostgreSQL:

```sql
SELECT username, password, role FROM users ORDER BY id DESC;
```
