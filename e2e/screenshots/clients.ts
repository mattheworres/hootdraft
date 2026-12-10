import { CLIENTS } from '../helpers/client';

/** The two sides of the report. An environment variable replaces the URL of a side. */
export const OLD_CLIENT_URL = process.env.SCREENSHOT_OLD_URL || CLIENTS.angularjs.baseURL;
export const NEW_CLIENT_URL = process.env.SCREENSHOT_NEW_URL || CLIENTS.angular.baseURL;
