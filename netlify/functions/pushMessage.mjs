/**
 * The banner the phone can show without waking GRam.
 *
 * A home-screen web app is frozen while another app is open, so the service worker often
 * never runs for the second row. iOS 18.4 and later show this JSON themselves. A `tag`
 * makes that replacement silent, which is why the second row vanished.
 */
export function walkPushMessage(body, navigate) {
  return {
    web_push: 8030,
    notification: {
      title: 'Weird walking',
      lang: 'en',
      body,
      navigate,
      silent: false,
    },
  };
}
