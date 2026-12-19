# Driver app: Sinhala wording for review

**Date:** 18 December 2026
**For:** the client, and the native Sinhala speaker they choose
**Status:** draft wording, written by us. Please correct it before release.
**Added 19 December 2026:** the `version.*` rows at the end (the update screens). They are drafts too.
**Added 19 December 2026:** the five `settings.legal`, `settings.privacy`, `settings.terms`, `settings.deleteAccount` and `settings.legalNote` rows (links to the privacy policy, terms and account-deletion pages in Settings). Drafts too. The pages themselves are in English only for now.

Every text the driver app shows, in English and in the draft Sinhala. Words in curly brackets, such as `{name}` or `{count}`, are filled in by the app (a name, a number, an amount). Please keep them exactly as they are, but move them wherever the Sinhala sentence needs them.

Send corrections as a list of the key (first column) and the new Sinhala text. We copy them into `i18n/si.ts`.

| Key | English | Sinhala (draft) |
|---|---|---|
| `common.tryAgain` | Try again | නැවත උත්සාහ කරන්න |
| `common.back` | Back | ආපසු |
| `common.close` | Close | වසන්න |
| `common.refresh` | Refresh | නැවුම් කරන්න |
| `common.loading` | Loading | පූරණය වෙමින් |
| `common.dismiss` | Dismiss | ඉවත් කරන්න |
| `common.amount` | Rs {amount} | රු. {amount} |
| `common.offline` | Check your connection and try again. | ඔබේ අන්තර්ජාල සම්බන්ධතාවය පරීක්ෂා කර නැවත උත්සාහ කරන්න. |
| `common.serverError` | Something went wrong. Please try again. | යම් දෝෂයක් සිදු විය. කරුණාකර නැවත උත්සාහ කරන්න. |
| `common.searchPlaceholder` | Search name, #ref or phone | නම, #අංකය හෝ දුරකථනය සොයන්න |
| `meal.breakfast` | Breakfast | උදේ ආහාරය |
| `meal.lunch` | Lunch | දිවා ආහාරය |
| `meal.dinner` | Dinner | රාත්‍රී ආහාරය |
| `session.closed` | Delivery time | බෙදාහැරීමේ වේලාව |
| `session.open` | Ordering open | ඇණවුම් විවෘතයි |
| `session.upcoming` | Ordering not open yet | ඇණවුම් තවම විවෘත නැත |
| `tabs.areas` | Areas | ප්‍රදේශ |
| `tabs.unpaid` | Unpaid | නොගෙවූ |
| `tabs.settings` | Settings | සැකසුම් |
| `status.waiting` | Waiting | රැඳී ඇත |
| `status.on_the_way` | On the way | මඟ දී |
| `status.delivered` | Delivered | බෙදාහැරියා |
| `status.failed` | Failed | අසාර්ථකයි |
| `status.cancelled` | Cancelled | අවලංගුයි |
| `pay.paid` | Paid | ගෙවා ඇත |
| `pay.unpaid` | Not paid | ගෙවා නැත |
| `areas.title` | My areas | මගේ ප්‍රදේශ |
| `areas.toDeliver` | {orders} orders · {parcels} parcels to deliver | බෙදාහැරීමට ඇණවුම් {orders} · පාර්සල් {parcels} |
| `areas.done` | {delivered} delivered · {collected} collected | බෙදාහැරූ {delivered} · එකතු කළ {collected} |
| `areas.allDelivered` | All delivered | සියල්ල බෙදාහැර ඇත |
| `areas.orders` | {orders} orders | ඇණවුම් {orders} |
| `areas.parcels` | {parcels} parcels to deliver | බෙදාහැරීමට පාර්සල් {parcels} |
| `areas.noSession` | You are not assigned to a meal session today. Please contact an administrator. | අද ඔබට කිසිදු ආහාර වාරයක් පවරා නැත. කරුණාකර පරිපාලකයෙකු අමතන්න. |
| `areas.noAreas` | You have no areas in this meal. | මෙම ආහාර වාරයේ ඔබට ප්‍රදේශ නැත. |
| `areas.manage` | Manage areas | ප්‍රදේශ කළමනාකරණය |
| `areas.loadError` | Couldn't load your areas | ඔබේ ප්‍රදේශ පූරණය කළ නොහැකි විය |
| `areas.countError` | Couldn't load this area's counts | මෙම ප්‍රදේශයේ ගණන් පූරණය කළ නොහැකි විය |
| `queue.waiting` | {count} updates waiting to send | යැවීමට බලාපොරොත්තුවෙන් යාවත්කාලීන {count} |
| `queue.cardWaiting` | Waiting to send | යැවීමට බලාපොරොත්තුවෙන් |
| `queue.cardRefused` | Not sent: {message} | යැවුණේ නැත: {message} |
| `queue.signInTitle` | Sign in again | නැවත පිවිසෙන්න |
| `queue.signInMessage` | Your updates are kept on this phone. Sign in again to send them. | ඔබේ යාවත්කාලීන මෙම දුරකථනයේ ඇත. ඒවා යැවීමට නැවත පිවිසෙන්න. |
| `queue.signIn` | Sign in | පිවිසෙන්න |
| `stops.toDeliver` | To deliver | බෙදාහැරීමට |
| `stops.delivered` | Delivered | බෙදාහැරූ |
| `stops.collected` | Collected | එකතු කළ |
| `stops.unpaid` | Unpaid | නොගෙවූ |
| `stops.ordersParcels` | {orders} orders · {parcels} parcels | ඇණවුම් {orders} · පාර්සල් {parcels} |
| `stops.filter.to_deliver` | To deliver | බෙදාහැරීමට |
| `stops.filter.delivered` | Delivered | බෙදාහැරූ |
| `stops.filter.failed` | Failed | අසාර්ථක |
| `stops.filter.all` | All | සියල්ල |
| `stops.group` | {address} · {count} orders | {address} · ඇණවුම් {count} |
| `stops.noAddress` | No address | ලිපිනයක් නැත |
| `stops.empty` | No orders here | මෙහි ඇණවුම් නැත |
| `stops.loadError` | Couldn't load the orders | ඇණවුම් පූරණය කළ නොහැකි විය |
| `stops.start` | Start delivery | බෙදාහැරීම අරඹන්න |
| `stops.startAfterClose` | Available after ordering closes | ඇණවුම් වැසූ පසු ලබාගත හැක |
| `stops.startTitle` | Start delivery? | බෙදාහැරීම අරඹන්නද? |
| `stops.startMessage` | Waiting orders in {area} will be marked "On the way" and their customers notified. | {area} හි රැඳී ඇති ඇණවුම් "මඟ දී" ලෙස සලකුණු කර පාරිභෝගිකයින්ට දැනුම් දෙනු ඇත. |
| `stops.startConfirm` | Start | අරඹන්න |
| `stops.started` | Delivery started | බෙදාහැරීම ආරම්භ විය |
| `stops.call` | Call {name} | {name} අමතන්න |
| `stops.more` | More | තවත් |
| `stops.parcels` | {count} parcels | පාර්සල් {count} |
| `stops.phoneEnding` | Phone …{digits} | දුරකථනය …{digits} |
| `stops.reason` | Reason: {reason} | හේතුව: {reason} |
| `handover.delivered` | Delivered | බෙදාහැරියා |
| `handover.failed` | Failed | අසාර්ථකයි |
| `handover.deliveredPaid` | Delivered, paid | බෙදාහැරියා, ගෙව්වා |
| `handover.deliveredNotPaid` | Delivered, not paid | බෙදාහැරියා, ගෙව්වේ නැත |
| `handover.wasItPaid` | Was it paid? | මුදල් ගෙව්වාද? |
| `handover.confirmDelivered` | Mark delivered to {name}? | {name} වෙත බෙදාහැරූ ලෙස සලකුණු කරන්නද? |
| `handover.deliveredAskPaid` | Delivered to {name}. Was it paid? | {name} වෙත බෙදාහැරියා. මුදල් ගෙව්වාද? |
| `handover.slidePaid` | Slide: delivered, paid | ස්ලයිඩ් කරන්න: බෙදාහැරියා, ගෙව්වා |
| `handover.pending` | {count} pending | බලාපොරොත්තුවෙන් {count} |
| `handover.undo` | Undo | අහෝසි කරන්න |
| `handover.undoBar` | Delivered to {name} · {payment} | {name} වෙත බෙදාහැරියා · {payment} |
| `handover.sendingIn` | Sending in {seconds} s | තත්පර {seconds} කින් යවයි |
| `fail.title` | Delivery failed | බෙදාහැරීම අසාර්ථකයි |
| `fail.placeholder` | What happened? (required) | සිදු වූයේ කුමක්ද? (අවශ්‍යයි) |
| `fail.submit` | Mark failed | අසාර්ථක ලෙස සලකුණු කරන්න |
| `fail.reason.notThere` | Customer not there | පාරිභෝගිකයා එහි නැත |
| `fail.reason.noAnswer` | Phone not answered | දුරකථනයට පිළිතුරු නැත |
| `fail.reason.wrongAddress` | Wrong address | වැරදි ලිපිනය |
| `fail.reason.refused` | Refused the order | ඇණවුම ප්‍රතික්ෂේප කළා |
| `more.title` | Order {ref} | ඇණවුම {ref} |
| `more.markPaid` | Mark paid | ගෙවූ ලෙස සලකුණු කරන්න |
| `more.markUnpaid` | Mark not paid | නොගෙවූ ලෙස සලකුණු කරන්න |
| `confirm.paidTitle` | Mark paid? | ගෙවූ ලෙස සලකුණු කරන්නද? |
| `confirm.unpaidTitle` | Mark not paid? | නොගෙවූ ලෙස සලකුණු කරන්නද? |
| `confirm.orderLine` | {name} · {ref} · {amount} | {name} · {ref} · {amount} |
| `unpaid.title` | Unpaid orders | නොගෙවූ ඇණවුම් |
| `unpaid.group` | {label} · {count} orders · {amount} | {label} · ඇණවුම් {count} · {amount} |
| `unpaid.today` | Today | අද |
| `unpaid.undated` | Undated | දිනයක් නැත |
| `unpaid.outstanding` | Outstanding: {count} orders · {amount} | ගෙවිය යුතු: ඇණවුම් {count} · {amount} |
| `unpaid.empty` | No unpaid orders | නොගෙවූ ඇණවුම් නැත |
| `unpaid.loadError` | Couldn't load unpaid orders | නොගෙවූ ඇණවුම් පූරණය කළ නොහැකි විය |
| `settings.title` | Settings | සැකසුම් |
| `settings.language` | Language | භාෂාව |
| `settings.english` | English | English |
| `settings.sinhala` | සිංහල | සිංහල |
| `settings.handover` | Handing over an order | ඇණවුමක් භාර දීම |
| `settings.twoStep` | Two steps | පියවර දෙකක් |
| `settings.twoStepHelp` | Tap Delivered, then answer "Was it paid?" | "බෙදාහැරියා" ඔබා, පසුව "මුදල් ගෙව්වාද?" යන්නට පිළිතුරු දෙන්න |
| `settings.oneTap` | One tap, with Undo | එක් ස්පර්ශයක්, අහෝසි කිරීම සමඟ |
| `settings.oneTapHelp` | Tap Delivered, paid or Delivered, not paid. Undo for {seconds} seconds. | "බෙදාහැරියා, ගෙව්වා" හෝ "බෙදාහැරියා, ගෙව්වේ නැත" ඔබන්න. තත්පර {seconds} ක් අහෝසි කළ හැක. |
| `settings.account` | Signed in as {name} | {name} ලෙස පිවිස ඇත |
| `settings.logout` | Log out | ඉවත් වන්න |
| `settings.logoutBlocked` | {count} updates are not sent yet. Connect to the internet to send them before logging out. | යාවත්කාලීන {count} ක් තවම යවා නැත. ඉවත් වීමට පෙර ඒවා යැවීමට අන්තර්ජාලයට සම්බන්ධ වන්න. |
| `settings.legal` | Privacy and terms | රහස්‍යතාව සහ කොන්දේසි |
| `settings.legalNote` | These pages open in your browser, in English. | මෙම පිටු ඔබේ බ්‍රවුසරයේ, ඉංග්‍රීසියෙන් විවෘත වේ. |
| `settings.privacy` | Privacy policy | රහස්‍යතා ප්‍රතිපත්තිය |
| `settings.terms` | Terms of service | සේවා කොන්දේසි |
| `settings.deleteAccount` | Delete my account | මගේ ගිණුම මකා දමන්න |
| `login.title` | Sign in | පිවිසෙන්න |
| `login.email` | Email | ඊමේල් |
| `login.password` | Password | මුරපදය |
| `login.submit` | Sign in | පිවිසෙන්න |
| `login.showPassword` | Show password | මුරපදය පෙන්වන්න |
| `login.hidePassword` | Hide password | මුරපදය සඟවන්න |
| `login.show` | Show | පෙන්වන්න |
| `login.hide` | Hide | සඟවන්න |
| `login.emailRequired` | Email is required | ඊමේල් අවශ්‍යයි |
| `login.passwordRequired` | Password is required | මුරපදය අවශ්‍යයි |
| `login.invalid` | Invalid email or password. Please try again | වැරදි ඊමේල් හෝ මුරපදය. නැවත උත්සාහ කරන්න |
| `login.notDriver` | Only delivery personnel are allowed to access this application | මෙම යෙදුමට පිවිසිය හැක්කේ බෙදාහරින්නන්ට පමණි |
| `login.pending` | Your account is pending approval. Please contact support | ඔබේ ගිණුම අනුමැතිය සඳහා රැඳී ඇත. කරුණාකර සහාය අමතන්න |
| `login.deleted` | Your account has been deleted. Please contact support | ඔබේ ගිණුම මකා දමා ඇත. කරුණාකර සහාය අමතන්න |
| `manage.title` | Manage areas | ප්‍රදේශ කළමනාකරණය |
| `manage.mine` | My areas | මගේ ප්‍රදේශ |
| `manage.free` | Free areas | නිදහස් ප්‍රදේශ |
| `manage.taken` | Covered by other drivers | වෙනත් බෙදාහරින්නන් ආවරණය කරයි |
| `manage.take` | Take | ගන්න |
| `manage.release` | Release | නිදහස් කරන්න |
| `manage.takeError` | Could not take this area | මෙම ප්‍රදේශය ගත නොහැකි විය |
| `manage.releaseError` | Could not release this area | මෙම ප්‍රදේශය නිදහස් කළ නොහැකි විය |
| `error.update` | Could not update | යාවත්කාලීන කළ නොහැකි විය |
| `version.requiredTitle` | Update the app | යෙදුම යාවත්කාලීන කරන්න |
| `version.requiredMessage` | This version of the app is no longer supported. Update it to keep delivering. | යෙදුමේ මෙම අනුවාදයට තවදුරටත් සහාය නොදක්වයි. බෙදාහැරීම දිගටම කරගෙන යාමට එය යාවත්කාලීන කරන්න. |
| `version.update` | Update | යාවත්කාලීන කරන්න |
| `version.fromStore` | Update RC Delivery from the App Store or Google Play. | App Store හෝ Google Play වෙතින් RC Delivery යාවත්කාලීන කරන්න. |
| `version.queueWaiting` | {count} order updates are still waiting to send. They stay on this phone and are sent after you update. | ඇණවුම් යාවත්කාලීන {count} ක් තවම යැවීමට ඇත. ඒවා මෙම දුරකථනයේ රැඳෙන අතර ඔබ යාවත්කාලීන කළ පසු යවනු ලැබේ. |
| `version.availableTitle` | A new version is available | නව අනුවාදයක් තිබේ |
| `version.availableMessage` | Update when you have a moment. | ඔබට අවස්ථාවක් ලැබුණු විට යාවත්කාලීන කරන්න. |
| `version.later` | Later | පසුව |
