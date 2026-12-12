// What scripts/smasher-toys.py measured on the cut-out pictures of the toys: photos of the real
// ones, and the mosquito, which is modelled. Written by that script: change the script and run
// it, not this file.
//
//   image, relief  the cut-out and how far each part of it stands out, as files of this edition
//   pixels         the cut-out's size as a picture
//   size           and in the game, in metres
//   hull           its convex outline in metres around its centre of area (x right, y up):
//                  what the physics collides with
//   middle         where the picture's middle lies from that centre
//   area, hullArea what is opaque of it and what the outline encloses, in square metres
export const MEASURED = {
  mosquito: {"image": "art/mosquito.webp", "relief": "art/mosquito-relief.png", "pixels": [640, 486], "size": [0.5, 0.3797], "hull": [[-0.1887, 0.1843], [-0.1746, 0.1929], [-0.1488, 0.1921], [0.2106, 0.1054], [0.266, -0.0173], [0.1824, -0.1399], [0.0043, -0.1806], [-0.1769, -0.1415], [-0.1926, -0.1126], [-0.2285, 0.0241]], "middle": [0.0192, 0.0061], "area": 0.0512, "hullArea": 0.1355},
  alien: {"image": "art/alien.webp", "relief": "art/alien-relief.png", "pixels": [640, 578], "size": [0.52, 0.4696], "hull": [[-0.0634, 0.2231], [-0.0073, 0.245], [0.0358, 0.245], [0.078, 0.2231], [0.1235, 0.1759], [0.2356, -0.1052], [0.2316, -0.1483], [0.2015, -0.1816], [0.1186, -0.2051], [-0.0252, -0.1848], [-0.1739, -0.1263], [-0.2535, -0.0654], [-0.2649, -0.0378], [-0.2559, 0.0012]], "middle": [-0.0138, 0.0207], "area": 0.14, "hullArea": 0.1489},
  blue: {"image": "art/blue.webp", "relief": "art/blue-relief.png", "pixels": [640, 302], "size": [0.92, 0.4341], "hull": [[0.4014, 0.2044], [0.456, 0.0276], [0.4373, -0.1248], [0.4157, -0.1421], [0.3439, -0.1608], [-0.3461, -0.2068], [-0.4338, -0.1996], [-0.4453, 0.1483], [0.3784, 0.2144]], "middle": [0.0032, 0.0046], "area": 0.2972, "hullArea": 0.3201},
  teal: {"image": "art/teal.webp", "relief": "art/teal-relief.png", "pixels": [640, 273], "size": [0.96, 0.4095], "hull": [[-0.4677, 0.0126], [-0.4047, 0.1836], [-0.3897, 0.1911], [0.2883, 0.1881], [0.4248, 0.1296], [0.4788, -0.0129], [0.4173, -0.1524], [0.3138, -0.2004], [-0.3972, -0.1719], [-0.4122, -0.1644], [-0.4542, -0.0594]], "middle": [0.0063, -0.0046], "area": 0.2807, "hullArea": 0.3256},
  hero: {"image": "art/hero.webp", "relief": "art/hero-relief.png", "pixels": [353, 640], "size": [0.5957, 1.08], "hull": [[0.0976, 0.5262], [0.295, 0.3929], [0.2562, -0.0594], [0.1836, -0.4846], [-0.056, -0.5471], [-0.191, -0.5319], [-0.2889, -0.1572], [-0.1978, 0.4908]], "middle": [0.0039, -0.0087], "area": 0.3794, "hullArea": 0.4995},
  dragon: {"image": "art/dragon.webp", "relief": "art/dragon-relief.png", "pixels": [640, 237], "size": [1.75, 0.648], "hull": [[0.8812, 0.0632], [0.8648, -0.0625], [0.8101, -0.1774], [0.389, -0.2758], [-0.3985, -0.2786], [-0.8442, -0.1692], [-0.8168, 0.1781], [0.121, 0.3394], [0.8347, 0.1207]], "middle": [0.0199, 0.0263], "area": 0.7741, "hullArea": 0.8313},
};
