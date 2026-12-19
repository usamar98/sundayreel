import { bundleDirector } from "./bundle-director";
import { checkDirectorRecording } from "../worker/director-check";
bundleDirector()
  .then(() =>
    checkDirectorRecording(
      process.env.CHANNEL || "chrome",
      process.argv.includes("--full"),
    ),
  )
  .then(console.log)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
