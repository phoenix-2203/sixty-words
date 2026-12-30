// The letter he uses when nobody else could write one in time.

import { ASKED, NEVER_ASKED } from "../content/saved-letters.js";
import { fit } from "./fit.js";

export const savedLetter = ({ left, asked }) => fit(asked ? ASKED : NEVER_ASKED, left);
