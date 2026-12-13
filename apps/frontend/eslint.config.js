import { reactInternalConfig } from "@lifequest/eslint-config/react-internal";

/** @type {import("eslint").Linter.Config[]} */
export default [...reactInternalConfig, { ignores: ["dist/**"] }];
