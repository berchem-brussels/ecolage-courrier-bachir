/**
 * Ce que lit un lecteur d'écran (0.11.5, E125 ; partagé en 0.11.7, action 92) : noms anglais des icônes d'Ant Design et de ses briques,
 * commandes sans nom. Utilisé par recette-v0115.mjs (écrans), recette-v0117.mjs (fenêtres et tiroirs) et contraste.spec.ts (démonstration).
 */

/** Noms des icônes d'Ant Design (paquet @ant-design/icons 5.6.1, sans le suffixe Outlined, Filled ou TwoTone) : ce qu'un lecteur d'écran lit. */
export const ICONS = new Set([
  'account-book aim alert alibaba align-center align-left align-right alipay alipay-circle alipay-square aliwangwang aliyun amazon amazon-circle',
  'amazon-square android ant-cloud ant-design apartment api apple appstore appstore-add area-chart arrow-down arrow-left arrow-right arrow-up arrows-alt',
  'audio audio-muted audit backward baidu bank bar-chart barcode bars behance behance-circle behance-square bell bg-colors bilibili block bold book',
  'border border-bottom border-horizontal border-inner border-left border-outer border-right border-top border-verticle borderless-table box-plot',
  'branches bug build bulb calculator calendar camera car caret-down caret-left caret-right caret-up carry-out check check-circle check-square chrome ci',
  'ci-circle clear clock-circle close close-circle close-square cloud cloud-download cloud-server cloud-sync cloud-upload cluster code code-sandbox',
  'code-sandbox-circle code-sandbox-square codepen codepen-circle codepen-square coffee column-height column-width comment compass compress console-sql',
  'contacts container control copy copyright copyright-circle credit-card crown customer-service dash dashboard database delete delete-column delete-row',
  'delivered-procedure deployment-unit desktop diff dingding dingtalk dingtalk-circle dingtalk-square disconnect discord dislike docker dollar',
  'dollar-circle dot-chart dot-net double-left double-right down down-circle down-square download drag dribbble dribbble-circle dribbble-square dropbox',
  'dropbox-circle dropbox-square edit ellipsis enter environment euro euro-circle exception exclamation exclamation-circle expand expand-alt experiment',
  'export eye eye-invisible facebook fall fast-backward fast-forward field-binary field-number field-string field-time file file-add file-done file-excel',
  'file-exclamation file-gif file-image file-jpg file-markdown file-pdf file-ppt file-protect file-search file-sync file-text file-unknown file-word',
  'file-zip filter fire flag folder folder-add folder-open folder-view font-colors font-size fork form format-painter forward frown fullscreen',
  'fullscreen-exit function fund fund-projection-screen fund-view funnel-plot gateway gif gift github gitlab global gold golden google google-circle',
  'google-plus google-plus-circle google-plus-square google-square group harmony-os hdd heart heat-map highlight history holder home hourglass html5',
  'idcard ie ie-circle ie-square import inbox info info-circle insert-row-above insert-row-below insert-row-left insert-row-right instagram insurance',
  'interaction issues-close italic java java-script key kubernetes laptop layout left left-circle left-square like line line-chart line-height link',
  'linkedin linux loading loading3-quarters lock login logout mac-command mail man medicine-box medium medium-circle medium-square medium-workmark meh',
  'menu menu-fold menu-unfold merge merge-cells message minus minus-circle minus-square mobile money-collect monitor moon more muted node-collapse',
  'node-expand node-index notification number one-to-one open-ai ordered-list paper-clip partition pause pause-circle pay-circle percentage phone',
  'pic-center pic-left pic-right picture pie-chart pinterest play-circle play-square plus plus-circle plus-square pound pound-circle poweroff printer',
  'product profile project property-safety pull-request pushpin python qq qq-circle qq-square qrcode question question-circle radar-chart',
  'radius-bottomleft radius-bottomright radius-setting radius-upleft radius-upright read reconciliation red-envelope reddit reddit-circle reddit-square',
  'redo reload rest retweet right right-circle right-square rise robot rocket rollback rotate-left rotate-right ruby safety safety-certificate save scan',
  'schedule scissor search security-scan select send setting shake share-alt shop shopping shopping-cart shrink signal signature sisternode sketch',
  'sketch-circle sketch-square skin skype slack slack-circle slack-square sliders small-dash smile snippets solution sort-ascending sort-descending sound',
  'split-cells spotify star step-backward step-forward stock stop strikethrough subnode sun swap swap-left swap-right switcher sync table tablet tag tags',
  'taobao taobao-circle taobao-square team thunderbolt tik-tok to-top tool trademark trademark-circle transaction translation trophy truck twitch twitter',
  'twitter-circle twitter-square underline undo ungroup unlock unordered-list up up-circle up-square upload usb user user-add user-delete user-switch',
  'usergroup-add usergroup-delete verified vertical-align-bottom vertical-align-middle vertical-align-top vertical-left vertical-right video-camera',
  'video-camera-add wallet warning wechat wechat-work weibo weibo-circle weibo-square whats-app wifi windows woman x yahoo youtube yuque zhihu',
  'zhihu-circle zhihu-square zoom-in zoom-out',
].join(' ').split(' '));

/** Noms anglais écrits en dur dans Ant Design et ses briques (rc-table, rc-segmented, rc-input-number, rc-notification, rc-tree). */
export const ENGLISH = new Set(['Select all', 'Custom selection', 'segmented control', 'Increase Value', 'Decrease Value', 'Close', 'for screen reader', 'Expand row', 'Collapse row']);

export const ROLES = new Set(['img', 'button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'option', 'checkbox', 'radio', 'switch', 'combobox', 'columnheader', 'treeitem']);

/**
 * Lit l'arbre d'accessibilité de la page et renvoie les noms en cause : une icône exposée sous son nom anglais, une commande dont le nom
 * commence par un nom d'icône (« plus Nouveau courrier »), un bouton sans nom. Les autres nœuds sont comptés pour le rapport.
 */
export async function audit(page, scope = 'body') {
  const tree = await (typeof scope === 'string' ? page.locator(scope).first() : scope).ariaSnapshot();
  const bad = [];
  let named = 0;
  for (const line of tree.split('\n')) {
    const m = /^\s*- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?/.exec(line);
    if (!m) continue;
    const role = m[1];
    const name = (m[2] || '').replace(/\\"/g, '"').trim();
    if (ENGLISH.has(name)) { bad.push(`${role} lu en anglais « ${name} »`); continue; }
    if (!ROLES.has(role)) continue;
    // Un nom d'icône est en minuscules ; un libellé de l'application commence par une majuscule ou un chiffre.
    if (ICONS.has(name) || ICONS.has(name.split(/\s+/)[0])) bad.push(role === 'img' ? `icône lue « ${name} »` : `${role} lu « ${name} »`);
    else if (role === 'button' && !name) bad.push('bouton sans nom');
    else if (role !== 'img') named += 1;
  }
  return { bad: [...new Set(bad)], named };
}
