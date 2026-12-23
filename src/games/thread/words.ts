// The word sets. Each line is: id | tier | title | words | ids of themes that must never share a level with it.
// `not` keeps every level fair: if a word could reasonably sit under two themes, those themes are kept apart.
// (Themes that contain the same word are kept apart automatically.) Words are at most 12 characters, to fit a card.
export interface Theme { id: string; tier: 1 | 2 | 3; title: string; words: string[]; not: string[] }
const LIST = `
bread|1|Breads|Bagel, Rye, Naan, Baguette, Pita, Focaccia, Sourdough, Brioche|breakfast cake
cheese|1|Cheeses|Brie, Cheddar, Gouda, Feta, Ricotta, Halloumi, Parmesan, Stilton|cake
pasta|1|Pasta shapes|Penne, Fusilli, Orzo, Farfalle, Rigatoni, Linguine, Macaroni, Ravioli|
herbs|1|Herbs|Basil, Thyme, Dill, Parsley, Oregano, Rosemary, Tarragon, Chives|spices veg tea water peel
spices|1|Spices|Cinnamon, Cumin, Turmeric, Paprika, Nutmeg, Saffron, Cardamom, Clove|herbs butter tea peel
tea|2|Kinds of tea|Oolong, Chai, Matcha, Earl Grey, Chamomile, Darjeeling, Rooibos, Sencha|coffee flowers herbs spices
coffee|2|On the coffee menu|Latte, Espresso, Mocha, Cappuccino, Americano, Cortado, Macchiato, Flat White|tea dessert butter
fruit|1|Fruit|Mango, Papaya, Lychee, Apricot, Pear, Pineapple, Guava, Nectarine|peel shell cake
veg|1|Vegetables|Carrot, Leek, Parsnip, Broccoli, Spinach, Turnip, Celery, Cabbage|peel cake herbs balls
trees|1|Trees|Oak, Birch, Willow, Maple, Cedar, Elm, Beech, Sycamore|
flowers|1|Flowers|Tulip, Daisy, Peony, Orchid, Marigold, Poppy, Dahlia, Iris|tea face
birds|1|Birds|Heron, Robin, Wren, Osprey, Puffin, Magpie, Sparrow, Owl|wings night baby
sea|1|Sea creatures|Octopus, Dolphin, Squid, Lobster, Whale, Seahorse, Jellyfish, Stingray|teeth shell
dogs|1|Dog breeds|Beagle, Poodle, Corgi, Whippet, Dalmatian, Husky, Pug, Greyhound|spots
insects|1|Insects|Ladybug, Cricket, Beetle, Moth, Ant, Termite, Dragonfly, Grasshopper|spots stripes wings night balls light butter shell vehicles
baby|1|Baby animals|Foal, Calf, Kitten, Cygnet, Fawn, Piglet, Gosling, Joey|bounce birds spots
weather|1|Weather|Drizzle, Fog, Hail, Breeze, Thunder, Sleet, Blizzard, Sunshine|snow rain light loud updown ball
planets|1|Planets|Mercury, Venus, Mars, Jupiter, Saturn, Neptune, Uranus, Earth|metals night spin
instruments|1|Musical instruments|Cello, Flute, Banjo, Oboe, Harp, Trombone, Piano, Tuba|keys strings
dances|1|Dances|Waltz, Tango, Salsa, Foxtrot, Polka, Samba, Rumba, Ballet|spin genres
balls|1|Ball sports|Tennis, Rugby, Basketball, Volleyball, Golf, Squash, Soccer, Softball|bounce roll ball strings veg insects beach
tools|1|In the toolbox|Hammer, Wrench, Pliers, Chisel, Screwdriver, Sandpaper, Drill, Tape Measure|teeth pairs garden sticky sewing desk
kitchen|1|Kitchen tools|Whisk, Ladle, Colander, Spatula, Grater, Rolling Pin, Peeler, Tongs|roll pairs pop cake spin teeth
furniture|1|Furniture|Sofa, Armchair, Wardrobe, Bookcase, Footstool, Desk, Dresser, Bench|fold book desk bed
cozy|1|Cozy clothes|Scarf, Mittens, Sweater, Slippers, Cardigan, Beanie, Robe, Fleece|pairs snow bed bath fabrics warm strings shoes fold rain
shoes|1|Shoes|Sandal, Loafer, Sneaker, Moccasin, Clog, Stiletto, Boot, Espadrille|pairs beach cozy
fabrics|1|Fabrics|Linen, Velvet, Denim, Silk, Corduroy, Wool, Satin, Tweed|cozy fold sewing warm bed
gems|1|Gemstones|Ruby, Emerald, Opal, Topaz, Sapphire, Garnet, Amethyst, Diamond|shapes blues cards metals
metals|1|Metals|Copper, Iron, Silver, Tin, Nickel, Zinc, Gold, Platinum|blues gems planets roll genres
shapes|1|Shapes|Circle, Triangle, Hexagon, Oval, Square, Pentagon, Trapezoid, Octagon|gems cards instruments
blues|2|Shades of blue|Navy, Cobalt, Teal, Azure, Cerulean, Indigo, Turquoise, Sky|gems metals genres
face|1|Parts of the face|Chin, Nose, Cheek, Eyebrow, Forehead, Lips, Eyelash, Dimple|pairs flowers roll ball pop
vehicles|1|On the road|Truck, Taxi, Scooter, Bus, Van, Motorbike, Ambulance, Minivan|loud roll small stripes insects light
boats|1|Boats|Canoe, Kayak, Ferry, Yacht, Raft, Gondola, Tugboat, Dinghy|homes
homes|1|Places to live|Cottage, Igloo, Castle, Bungalow, Apartment, Cabin, Houseboat, Yurt|boats wings fairy snow camping
water|1|Bodies of water|Lake, Pond, Lagoon, River, Creek, Ocean, Bay, Fjord|rain herbs updown
dessert|1|Desserts|Brownie, Tiramisu, Cheesecake, Trifle, Sundae, Pavlova, Cupcake, Sorbet|cake breakfast sticky coffee butter
breakfast|1|For breakfast|Pancakes, Omelet, Oatmeal, Waffles, Granola, Bacon, Cereal, Hash Browns|bread cake dessert sticky shell fruit
bath|1|Bath time|Shampoo, Sponge, Towel, Loofah, Rubber Duck, Bubbles, Soap, Bathrobe|cozy cake fold pop teeth cooking beach
desk|1|On your desk|Stapler, Pencil, Notebook, Ruler, Eraser, Paper Clip, Highlighter, Scissors|pairs keys furniture sticky book sewing fold tools light
camping|1|Packed for camping|Tent, Lantern, Sleeping Bag, Compass, S'mores, Bug Spray, Firewood, Flashlight|light warm sticky beach bed roll homes fold flash
beach|1|At the beach|Sandcastle, Sunscreen, Seashell, Parasol, Beach Ball, Surfboard, Flip-Flops, Snorkel|balls shoes pairs bath roll bounce shell camping fold peel sea water
fairy|1|In a fairy tale|Dragon, Princess, Giant, Magic Wand, Goblin, Witch, Beanstalk, Unicorn|big homes wings teeth night
snow|1|Snowy day|Sled, Snowman, Skis, Icicle, Snowball, Ice Skates, Hot Cocoa, Snowflake|weather pairs cozy warm ball coffee homes rain
garden|1|In the garden shed|Rake, Trowel, Spade, Hose, Wheelbarrow, Watering Can, Shears, Flowerpot|tools cards sewing pairs vehicles roll teeth
jobs|1|Jobs|Baker, Plumber, Nurse, Teacher, Architect, Florist, Pilot, Librarian|keys stripes spin
genres|1|Kinds of music|Jazz, Reggae, Blues, Opera, Folk, Disco, Soul, Country|blues dances spin metals
cards|2|Card games|Poker, Rummy, Bridge, Go Fish, Snap, Hearts, Blackjack, Solitaire|table shapes gems garden loud book fold
table|2|Board games|Chess, Checkers, Backgammon, Mancala, Dominoes, Ludo, Mahjong|cards spots roll
marks|2|Punctuation|Comma, Hyphen, Colon, Apostrophe, Period, Semicolon, Ellipsis, Dash|time walks book
time|2|Lengths of time|Minute, Decade, Century, Week, Hour, Second, Fortnight, Month|marks small ball flash
quiet|2|Quiet sounds|Whisper, Rustle, Murmur, Hum, Purr, Sigh, Patter, Trickle|loud
loud|2|Loud noises|Bang, Siren, Roar, Boom, Jackhammer, Airhorn, Shout|quiet weather pop cards vehicles fairy
walks|2|Ways to walk|Stroll, Amble, March, Stride, Tiptoe, Wander, Saunter, Strut|marks dances
cooking|2|Ways to cook|Simmer, Roast, Fry, Bake, Poach, Steam, Grill, Sauté|bath
hair|2|Hairstyles|Braid, Bun, Ponytail, Bob, Mohawk, Pigtails, Perm, Mullet|bread sewing teeth
sewing|2|In the sewing box|Needle, Thread, Thimble, Bobbin, Pincushion, Button, Zipper, Ribbon|teeth hair desk garden tools fabrics strings
glad|2|Feeling good|Joyful, Content, Cheerful, Merry, Blissful, Delighted, Glad, Jolly|
bed|2|At bedtime|Pillow, Blanket, Pajamas, Lullaby, Night-Light, Teddy Bear, Duvet, Storybook|cozy light night warm fold pairs camping furniture fabrics book
small|2|Very small|Tiny, Petite, Mini, Wee, Teeny, Itty-Bitty, Microscopic|big time vehicles
big|2|Very big|Huge, Enormous, Colossal, Vast, Gigantic, Massive, Immense, Jumbo|small fairy
teeth|3|Has teeth|Comb, Saw, Zipper, Gear, Shark, Crocodile, Vampire, Beaver|sea fairy tools bath hair stripes spots night sewing garden kitchen
keys|3|Has keys|Piano, Laptop, Janitor, Calculator, Map, Jailer, Typewriter, Accordion|instruments jobs desk fold
pairs|3|Comes in pairs|Socks, Gloves, Earrings, Twins, Chopsticks, Pants, Glasses, Cufflinks|shoes snow cozy desk tools kitchen face bed beach garden warm wings
fold|3|Things you fold|Laundry, Origami, Napkin, Map, Letter, Paper Plane, Lawn Chair, Umbrella|bath bed furniture beach cards cozy fabrics desk rain camping kitchen wings
roll|3|Things that roll|Marble, Dice, Wheel, Log, Tumbleweed, Bowling Ball, Eyes, Barrel|balls table face vehicles camping beach kitchen metals garden spin bounce spots
stripes|3|Has stripes|Zebra, Tiger, Barber Pole, Candy Cane, Bumblebee, Referee, Crosswalk, Skunk|insects jobs teeth spin wings vehicles night
spots|3|Has spots|Leopard, Ladybug, Dalmatian, Giraffe, Domino, Toadstool, Cheetah, Dice|table dogs insects baby teeth roll
wings|3|Has wings|Airplane, Angel, Bat, Butterfly, Pegasus, Mansion, Eagle, Hospital|birds insects fairy homes night stripes pairs fold
sticky|3|Sticky things|Honey, Glue, Tape, Syrup, Toffee, Jam, Chewing Gum, Sap|tools desk breakfast dessert camping stripes butter
bounce|3|Things that bounce|Trampoline, Kangaroo, Pogo Stick, Spring, Rubber Ball, Bad Check|balls beach baby roll updown water
night|3|Out at night|Stars, Moon, Owl, Bat, Firefly, Hedgehog, Raccoon, Werewolf|insects fairy bed light birds wings planets teeth stripes flash
warm|3|Keeps you warm|Fireplace, Radiator, Hug, Blanket, Campfire, Soup, Heated Seat|cozy snow bed fabrics bath tea coffee camping light pairs
light|3|Gives off light|Candle, Lamp, Sun, Firefly, Torch, Lighthouse, Neon Sign, Lightning|weather camping night bed insects planets warm flash snow desk vehicles homes
ball|3|Goes before “ball”|Foot, Eye, Meat, Basket, Pin, Base, Snow, Fire|balls snow face weather warm cake kitchen rain sewing garden flash
flash|3|Goes before “light”|Moon, Flash, Day, Spot, Traffic, Stop, Head|light night time face planets ball bed
cake|3|Goes before “cake”|Cup, Pan, Cheese, Fruit, Carrot, Short, Sponge, Birthday|dessert breakfast fruit cheese bread veg bath kitchen butter
butter|3|Goes after “butter”|Fly, Cup, Milk, Scotch, Bean, Finger, Nut|insects coffee cake spices dessert sticky tools veg rain
rain|3|Goes after “rain”|Bow, Coat, Drop, Forest, Fall, Water, Storm|weather water cozy snow updown fold butter
book|3|Goes after “book”|Worm, Shelf, Mark, Case, Store, Club, Keeper|furniture cards bed desk marks jobs insects
peel|3|Things you peel|Banana, Orange, Potato, Sticker, Onion, Sunburn, Garlic|fruit veg spices herbs sticky beach
shell|3|Has a shell|Turtle, Snail, Egg, Walnut, Taco, Oyster, Coconut, Hermit Crab|sea breakfast fruit beach insects
pop|3|Things that pop|Balloon, Popcorn, Cork, Bubble Wrap, Toaster, Your Ears, Champagne, Weasel|loud bath kitchen face updown
strings|3|Has strings|Guitar, Kite, Puppet, Yo-Yo, Violin, Racket, Hoodie, Harp|instruments cozy balls sewing updown spin
updown|3|Goes up and down|Elevator, Seesaw, Escalator, Tide, Yo-Yo, Thermometer, Drawbridge, Stock Market|bounce water strings pop weather rain
spin|3|Things that spin|Top, Fan, Carousel, Globe, Windmill, Ballerina, Record, Dreidel|roll dances planets genres jobs stripes kitchen strings
`;
export const THEMES: Theme[] = LIST.trim().split('\n').map(line => {
  const [id, tier, title, words, not] = line.split('|');
  return { id, tier: +tier as Theme['tier'], title, words: words.split(', '), not: not ? not.split(' ') : [] };
});
export const clash = (a: Theme, b: Theme) => a.not.includes(b.id) || b.not.includes(a.id) || a.words.some(w => b.words.includes(w));
