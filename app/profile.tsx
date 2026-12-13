import { Redirect, type Href } from 'expo-router';

/** Profile was a page of its own until 1.10.49. Kept so an app left open on it still lands. */
export default function ProfileRedirect() {
  return <Redirect href={'/settings?open=profile' as Href} />;
}
