# Demo script

Takes 5 to 10 minutes. Run `pnpm build && pnpm start` and open http://localhost:3000.

1. **Immediate check.** Load "Short password". The message appears at once. Under Requests there is no new entry: stage 1 needs no server. The field also turns red without any class binding in the template: open "Error styles" under "Understand it".
2. **Check while typing.** Load "Email taken". Stage 2 switches to "Checking", then the server rejects the address. Open the request to see the answer.
3. **Cross-field rule.** Load "Passwords differ". The error is on the second password field.
4. **The server decides.** Load "Invalid, stages 1 and 2 off" and press Register. Open the request: the invalid data was really sent. The server returns 400, and every field shows its message.
5. **Same answer.** Turn stage 1 on again. The errors stay, now reported by both stages with the same code, number and text.
6. **Business rule.** Load "Email taken, stage 2 off" and press Register. The schema accepts the data, the server still returns 409.
7. **Language.** Switch to Deutsch and repeat step 4. It is the same build and the same server answer.
8. **Server gone.** Stop the server and press Register. The app says that the input was not judged, and marks no field.
9. **Change one number.** In `libs/contracts/src/constraints.ts`, set the password minimum to 12. Build and start again. Browser, server and both languages now say 12. `pnpm verify:constraint-change` proves this automatically.
10. **Code and migration.** Continue with "Understand it" and "Evaluate the migration" on the page.
