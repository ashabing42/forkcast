// Photos for the recipes that come with Forkcast: the starter recipes in My recipes and Forkcast's
// own suggestions. All are free to use under the Unsplash License (https://unsplash.com/license),
// which allows use in an app without asking or paying. Credit isn't required, but each photo keeps
// its photographer and page here, and the list is in docs/photo-credits.md.
//
// Most load straight from Unsplash's image server, which sends a size that suits the screen. The
// curry is the same photo the landing page uses, kept in public/recipes/.
//
// Recipes you add bring their own photo (or none), and Spoonacular recipes bring theirs.

export type DishPhoto = {
  /** Web address of the photo. */
  src: string
  /** Who took it. */
  by: string
  /** Its page on Unsplash. */
  page: string
}

/** A photo on Unsplash's image server, cropped and sized for a recipe card. */
function unsplash(id: string, by: string, slug: string): DishPhoto {
  return {
    src: `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=720&h=480&q=70`,
    by,
    page: `https://unsplash.com/photos/${slug}`,
  }
}

const curry: DishPhoto = {
  src: '/recipes/chickpea-spinach-curry.webp',
  by: 'Alvaro Bernal',
  page: 'https://unsplash.com/@alvarobernal',
}
const lentilSoup = unsplash('1642497394078-4794e837019c', 'Karyna Panchenko', 'a-bowl-of-carrot-soup-with-parsley-on-top-2beCqCd8mAc')

/** By recipe: a starter recipe's slug, or a suggestion's id. */
const photos: Record<string, DishPhoto> = {
  // Starter recipes (My recipes)
  'chickpea-spinach-curry': curry,
  'tomato-red-lentil-soup': lentilSoup,
  'lemon-herb-chicken-traybake': unsplash('1680098021573-b9402ee336ec', 'Babs Gorniak', 'two-bowls-of-food-with-lemons-meat-and-vegetables-xgDsiUC5p-w'),
  'egg-fried-rice': unsplash('1603133872878-684f208fb84b', 'Christopher Alvarenga', 'fried-rice-with-peas-and-carrots-rQX9eVpSFz8'),
  'creamy-mushroom-pasta': unsplash('1608219992759-8d74ed8d76eb', 'Sama Hosseini', 'pasta-dish-on-white-ceramic-bowl-wTBGTwHlf0c'),
  'banana-oat-pancakes': unsplash('1528207776546-365bb710ee93', 'nikldn', 'qp7WA8AV2x0'),
  'avocado-egg-toast': unsplash('1770306925042-05987831cb6e', 'Taylor Friehl', 'zU_x3GT4ByQ'),
  'berry-chia-pudding': unsplash('1651256785597-4efe48fd71f9', 'Maryam Sicard', 'ie1q-Eq0_LY'),
  'spinach-feta-omelette': unsplash('1677844592730-ce9c936d8f1a', 'Bakd&Raw by Karolin Baitinger', 'SCZP5rvZINk'),
  'greek-chickpea-salad': unsplash('1568803776598-57e3cf2f90fc', 'dimitri.photography', 'JDP_yzauSYg'),
  'minestrone-soup': unsplash('1643786661490-966f1877effa', 'Elena Leya', 'RHLtemkEAaM'),
  'cheesy-jacket-potatoes': unsplash('1642522685167-cf414ea225be', 'Yolanda Djajakesukma', 'ZarbohKJIQ8'),
  'black-bean-quesadillas': unsplash('1673990349292-ed2dfa7988c9', 'Benjamin Guardia', '_BW-YmENFcM'),
  'butternut-squash-soup': unsplash('1476718406336-bb5a9690ee2a', 'Cala', 'w6ftFbPCs9I'),
  'chicken-noodle-soup': unsplash('1555126634-323283e090fa', 'Mae Mu', 'H5Hj8QV2Tx4'),
  'crispy-roasted-chickpeas': unsplash('1568747244129-86a6c6541414', 'dimitri.photography', 'LKKl3WFcwzQ'),
  'banana-oat-cookies': unsplash('1631311253861-52eaf0337adb', 'Caroline Green', 'Ir1EmjxRua4'),
  'guacamole-veg-sticks': unsplash('1680992071073-cb1696ba8d3e', 'Zoshua Colah', 'iiMIegrG3Ag'),
  'sweet-potato-black-bean-chilli': unsplash('1658308766948-01c85ade2737', 'Svitlana', 'VAbBclifmvY'),
  'turkey-meatball-spaghetti': unsplash('1632808664408-f8ab196b0523', 'Mina Rad', 'g9HxajIIvX4'),
  'thai-green-chicken-curry': unsplash('1668665772043-bdd32e348998', 'Andrew Relf', 'qEzLiabQe8M'),
  'tofu-veg-noodles': unsplash('1634864572865-1cf8ff8bd23d', 'Focused on You', 'grDcbeK2MRY'),
  'baked-fish-lemon-tomatoes': unsplash('1665401015549-712c0dc5ef85', 'Keesha\'s Kitchen', 'KRbF_wsztBE'),
  'lentil-shepherds-pie': unsplash('1696935257293-9ec4f03074a1', 'The Fry Family Food Co.', 'LHr6EN-B8NQ'),
  'veggie-flatbread-pizzas': unsplash('1584365685547-9a5fb6f3a70c', 'Sahand Hoseini', 'BMVAYjPf6mU'),
  'pesto-pasta-tomatoes': unsplash('1473093295043-cdd812d0e601', 'Eaters Collective', '12eHC6FxPyg'),

  // Forkcast's suggestions: breakfast
  porridge: unsplash('1555078604-b2379f0e964a', 'Mae Mu', 'food-in-bowl-t-0rX27Xiy0'),
  'overnight-oats': unsplash('1681150405668-cd5b2a37195d', 'Jessica Arias', 'a-jar-of-food-sitting-on-top-of-a-wooden-table-jQqdHj6oT6k'),
  'eggs-toast': unsplash('1687630433865-f86f07be989a', 'Imad 786', 'a-bowl-of-scrambled-eggs-next-to-a-slice-of-bread-qla1_604R4c'),
  'yogurt-bowl': unsplash('1552320764-9fc870798a3f', 'Niclas Illg', 'round-white-glass-bowl-URTkjdRhQLk'),
  shakshuka: unsplash('1582492710145-d723e0a219f8', 'amirali mirhashemian', 'stainless-steel-bowl-with-food-K9oKpOebg84'),

  // Lunch
  'lentil-soup': unsplash('1605909388460-74ec8b204127', 'Jezebel Rose', 'soup-in-white-ceramic-bowl-KGw62KtHzxA'),
  'chicken-wrap': unsplash('1626700051175-6818013e1d4f', 'Max Griss', 'white-and-brown-food-on-white-ceramic-plate-Spp1G283dow'),
  'tuna-pasta': unsplash('1630492782892-74f99406dc59', 'engin akyurt', 'pasta-dish-on-white-ceramic-bowl-X4QCAodTlh0'),
  'halloumi-bowl': unsplash('1691200007743-0652bbbc1d7d', 'sheri silver', 'a-white-plate-topped-with-food-next-to-a-knife-and-fork-m3dnHi0ueh0'),
  'cheese-toastie': unsplash('1647338732688-6c1930461cc3', 'Abbie Newton', 'a-sandwich-on-a-plate-being-held-by-a-person-zfrKIPc1-Nw'),

  // Snacks
  hummus: unsplash('1637949385162-e416fb15b2ce', 'Ludovic Avice', 'a-bowl-of-hummus-with-a-garnish-on-top-yr-sW_x9aHk'),
  'energy-balls': unsplash('1678554500191-3885a6fbf8c2', 'Ophélie Pgt', 'a-wooden-bowl-filled-with-nuts-next-to-a-jar-of-nuts-LKr0kSqMAEE'),
  'apple-pb': unsplash('1572269852948-434ae794bb1b', 'sheri silver', 'apple-beside-peanut-butter-zBdYOipnD9s'),
  'banana-bread': unsplash('1767065887793-f68f736ea9d6', 'Diego Arenas de Rodrigo', 'slices-of-banana-bread-on-a-wooden-cutting-board-bWj_oZPjXS8'),

  // Dinner
  curry,
  'stir-fry': unsplash('1783375175952-705a0600e05c', 'sheri silver', 'a-bowl-of-beef-and-broccoli-with-white-rice-BA2UZ6w8JfY'),
  bolognese: unsplash('1622973536968-3ead9e780960', 'Homescreenify', 'spaghetti-on-white-ceramic-plate-sA3wymYqyaI'),
  salmon: unsplash('1613293984606-b797e2c48842', 'Sean Bernstein', 'white-ceramic-plate-with-brown-and-white-food-HlRQFgD8psA'),
  'chicken-tray': unsplash('1638905100776-d8cdf6307f16', 'Filipp Romanovski', 'a-pan-filled-with-chicken-and-vegetables-covered-in-sauce-5V_PoG__5EU'),
  risotto: unsplash('1609770424775-39ec362f2d94', 'Max Griss', 'cooked-rice-with-green-vegetable-on-white-round-plate-D9fAmtjC284'),
  fajitas: unsplash('1666025954339-97a97468de17', 'Hybrid Storytellers', 'a-bowl-of-food-820MBdkIVbA'),
  dal: unsplash('1626500154744-e4b394ffea16', 'VD Photography', 'soup-in-white-ceramic-bowl-WM0qTXnH41Q'),
}

/** The photo for a starter recipe (by slug) or a suggestion (by id), if it has one. */
export function dishPhoto(key: string): DishPhoto | undefined {
  return photos[key]
}

/** Every photo, for the credits list and the test that checks each recipe has one. */
export const allDishPhotos = photos
