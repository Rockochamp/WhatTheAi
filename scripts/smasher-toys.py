"""Turns photos of the real toys into what Project Smasher throws.

    python scripts/smasher-toys.py --photos <folder> --models <folder>
    python scripts/smasher-toys.py --only mosquito

For every toy the game gets three things, written to
games/smasher/claude_fable_5_2/art/ and toys.data.js beside it:

  <toy>.webp        the toy cut out of its photo, on a transparent ground
  <toy>-relief.png  how near each part of it was to the camera (white = near):
                    the game raises the picture by this, so the toy has a
                    front that catches the light and turns like a solid thing
  an outline        the toy's convex outline in metres around its centre of
                    area, which is what the physics collides with

Nothing of the photographed toys is drawn or generated: the pictures are the
photos, cropped to the toy and cut free of the floor they stood on. The
photos themselves are not in this repository; a crop box per toy below says
which part of which photo is used, and no crop reaches a person.

One toy was never on the floor: the mosquito. It is modelled and drawn by
smasher_mosquito.py, which hands over the same two things a photo ends up
as, a cut-out picture and its relief. `--only` makes the named toys anew and
leaves the others as toys.data.js has them; without photographed toys among
them it needs neither the photos nor the models.

Two open models do the work, both fetched once into the models folder:

  isnet-general-use.onnx        cuts the toy from its background (IS-Net, via
                                the rembg package; both Apache-2.0 / MIT)
                                https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx
  depth_anything_v2_vits.onnx   estimates the relief (Depth Anything V2 Small,
                                Apache-2.0)
                                https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx

Needs: pip install rembg onnxruntime opencv-python-headless scipy pillow numpy
"""
import argparse
import json
import os
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "games/smasher/claude_fable_5_2"
SPRITE = 640  # the longer side of a toy's picture, in pixels
RELIEF = 224  # and of its relief

# id: the photo, the part of it that holds the toy (left, top, right, bottom as fractions of the
# upright photo), quarter turns to the left that point the toy's front to the right, and its
# longest side in the game, in metres. The photos are named as the phone named them. A toy with a
# `model` instead is drawn by the script of that name (smasher_<model>.py).
TOYS = {
    "mosquito": dict(model="mosquito", length=0.5),
    "alien": dict(photo="IMG_2595", box=(0.26, 0.24, 0.74, 0.72), turns=0, length=0.52),
    "blue": dict(photo="IMG_2594", box=(0.16, 0.12, 0.76, 0.86), turns=1, length=0.92),
    "teal": dict(photo="IMG_2593", box=(0.22, 0.18, 0.78, 0.80), turns=1, length=0.96),
    "hero": dict(photo="IMG_2592", box=(0.10, 0.12, 0.80, 0.90), turns=0, length=1.08),
    "dragon": dict(photo="IMG_2591", box=(0.66, 0.06, 0.94, 0.90), turns=1, length=1.75),
}
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def find(folder, stem):
    for path in sorted(Path(folder).iterdir()):
        if path.stem.lower() == stem.lower() and path.suffix.lower() in (".jpg", ".jpeg", ".heic", ".png"):
            return path
    raise SystemExit(f"{stem}: no such photo in {folder}")


def cut_out(crop, session):
    """The crop with the floor made transparent: the largest connected piece is the toy."""
    from rembg import remove
    from scipy import ndimage

    rgba = np.asarray(remove(crop, session=session, post_process_mask=False)).copy()
    alpha = rgba[..., 3]
    labels, n = ndimage.label(alpha > 100)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(labels), labels, index=range(1, n + 1))
        keep = ndimage.binary_dilation(labels == 1 + int(np.argmax(sizes)), iterations=6)
        rgba[..., 3] = np.where(keep, alpha, 0)
    return rgba


def relief_of(crop, inside, session):
    """Nearness to the camera inside the toy's outline, 0 to 1, with the floor around it as zero."""
    from scipy import ndimage

    w, h = crop.size
    side = max(w, h)
    left, top = (side - w) // 2, (side - h) // 2
    # the model takes a square of 518 pixels: the crop is set into one, its edges drawn out to the sides
    square = np.pad(np.asarray(crop), ((top, side - h - top), (left, side - w - left), (0, 0)), mode="edge")
    x = np.asarray(Image.fromarray(square).resize((518, 518), Image.BICUBIC), dtype=np.float32) / 255
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None].astype(np.float32)
    depth = np.squeeze(session.run(None, {session.get_inputs()[0].name: x})[0]).astype(np.float32)
    depth = np.asarray(Image.fromarray(depth).resize((side, side), Image.BICUBIC))[top : top + h, left : left + w]
    # the floor is a plane fitted to a ring just outside the toy
    ring = ndimage.binary_dilation(inside, iterations=30) & ~ndimage.binary_dilation(inside, iterations=8)
    ys, xs = np.nonzero(ring)
    plane, *_ = np.linalg.lstsq(np.c_[xs, ys, np.ones_like(xs)], depth[ys, xs], rcond=None)
    yy, xx = np.mgrid[0:h, 0:w]
    rel = depth - (plane[0] * xx + plane[1] * yy + plane[2])
    lo, hi = np.percentile(rel[inside], [1, 99.5])
    lo = max(lo, 0)
    rel = np.clip((rel - lo) / (hi - lo + 1e-6), 0, 1)
    rel = ndimage.gaussian_filter(rel, 2.0)
    # Toward its outline the relief comes down to the floor, so the toy is closed all round; and it
    # arrives there level, so that the outline is cut out of a flat rim and comes out clean.
    edge = np.clip(ndimage.distance_transform_edt(inside) / (0.05 * max(w, h)), 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    return np.where(inside, rel * edge, 0)


def clean_edges(rgba):
    """Takes the floor's colour out of the toy's rim: every pixel that is not fully the toy gets the
    colour of the nearest one that is, and the rim itself is drawn in by a pixel."""
    from scipy import ndimage

    alpha = rgba[..., 3].astype(np.float32) / 255
    alpha = ndimage.gaussian_filter(ndimage.grey_erosion(alpha, size=(3, 3)), 0.6)
    solid = alpha > 0.97
    _, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
    out = rgba.copy()
    out[..., :3] = rgba[iy, ix, :3]
    out[..., 3] = np.round(np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    return out


def outline(alpha, metres_per_pixel):
    """The convex outline of what is opaque, in metres around its own centre of area, x right and y up,
    and where the picture's middle lies from there."""
    import cv2

    mask = (alpha > 128).astype(np.uint8)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    hull = cv2.convexHull(np.vstack(contours))
    for tolerance in np.arange(0.004, 0.05, 0.002):
        poly = cv2.approxPolyDP(hull, tolerance * cv2.arcLength(hull, True), True)
        if len(poly) <= 14:
            break
    poly = poly.reshape(-1, 2).astype(np.float64)
    m = cv2.moments(poly.astype(np.float32))
    cx, cy = m["m10"] / m["m00"], m["m01"] / m["m00"]
    points = [[round((x - cx) * metres_per_pixel, 4), round((cy - y) * metres_per_pixel, 4)] for x, y in poly]
    h, w = alpha.shape
    middle = [round((w / 2 - cx) * metres_per_pixel, 4), round((cy - h / 2) * metres_per_pixel, 4)]
    area = float(cv2.contourArea(poly.astype(np.float32))) * metres_per_pixel**2
    return points, middle, round(area, 4), round(float(mask.sum()) * metres_per_pixel**2, 4)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--photos", help="the folder with the photos of the toys")
    parser.add_argument("--models", help="the folder with the two .onnx models")
    parser.add_argument("--only", help="make only these toys anew (their ids, with commas between them); the others stay as toys.data.js has them")
    parser.add_argument("--sheet", help="also write a picture of all cut-outs to look at")
    args = parser.parse_args()
    only = set(args.only.split(",")) if args.only else set(TOYS)
    if only - set(TOYS):
        raise SystemExit(f"no such toy: {', '.join(sorted(only - set(TOYS)))}")
    matting = depth = None
    if any("photo" in TOYS[name] for name in only):
        if not (args.photos and args.models):
            raise SystemExit("the photographed toys need --photos and --models")
        os.environ["U2NET_HOME"] = args.models
        os.environ["MODEL_CHECKSUM_DISABLED"] = "1"
        import onnxruntime as ort
        from rembg import new_session

        matting = new_session("isnet-general-use")
        options = ort.SessionOptions()
        options.enable_cpu_mem_arena = False
        depth = ort.InferenceSession(str(Path(args.models) / "depth_anything_v2_vits.onnx"), options, providers=["CPUExecutionProvider"])
    art = OUT / "art"
    art.mkdir(parents=True, exist_ok=True)
    # what toys.data.js says of the toys that are left as they are
    kept = {}
    if args.only:
        for line in (OUT / "toys.data.js").read_text().splitlines():
            entry = re.match(r"  (\w+): (\{.*\}),$", line)
            if entry:
                kept[entry[1]] = json.loads(entry[2])
    data, tiles = {}, []
    for name, toy in TOYS.items():
        if name not in only:
            if name not in kept:
                raise SystemExit(f"{name} is not in toys.data.js yet: it has to be made")
            data[name] = kept[name]
            continue
        if "model" in toy:
            # a modelled toy comes as the photos end up: its picture on a transparent ground, and its relief
            import importlib

            rgba, relief = importlib.import_module(f"smasher_{toy['model']}").render()
            toy = dict(turns=0, **toy)
        else:
            photo = ImageOps.exif_transpose(Image.open(find(args.photos, toy["photo"]))).convert("RGB")
            w, h = photo.size
            left, top, right, bottom = toy["box"]
            crop = photo.crop((int(left * w), int(top * h), int(right * w), int(bottom * h)))
            rgba = cut_out(crop, matting)
            inside = rgba[..., 3] > 127
            relief = relief_of(crop, inside, depth)
            rgba = clean_edges(rgba)
        # trimmed to the toy, with a little air around it
        ys, xs = np.nonzero(rgba[..., 3] > 8)
        pad = 6
        x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
        y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad)
        sprite = Image.fromarray(rgba[y0:y1, x0:x1]).rotate(90 * toy["turns"], expand=True)
        raised = Image.fromarray(np.round(relief[y0:y1, x0:x1] * 255).astype(np.uint8)).rotate(90 * toy["turns"], expand=True)
        scale = SPRITE / max(sprite.size)
        sprite = sprite.resize((round(sprite.width * scale), round(sprite.height * scale)), Image.LANCZOS)
        scale = RELIEF / max(raised.size)
        raised = raised.resize((round(raised.width * scale), round(raised.height * scale)), Image.LANCZOS)
        sprite.save(art / f"{name}.webp", quality=90, alpha_quality=96, method=6, exact=True)
        raised.save(art / f"{name}-relief.png", optimize=True)
        metres = toy["length"] / max(sprite.size)
        hull, middle, hull_area, area = outline(np.asarray(sprite)[..., 3], metres)
        data[name] = dict(
            image=f"art/{name}.webp",
            relief=f"art/{name}-relief.png",
            pixels=list(sprite.size),
            size=[round(sprite.width * metres, 4), round(sprite.height * metres, 4)],
            hull=hull,
            middle=middle,
            area=area,
            hullArea=hull_area,
        )
        tiles.append(sprite)
        print(f"{name}: {sprite.size[0]}x{sprite.size[1]} px, {data[name]['size'][0]} x {data[name]['size'][1]} m, outline of {len(hull)} points")
    lines = ",\n".join(f"  {name}: {json.dumps(entry)}" for name, entry in data.items())
    (OUT / "toys.data.js").write_text(
        "// What scripts/smasher-toys.py measured on the cut-out pictures of the toys: photos of the real\n"
        "// ones, and the mosquito, which is modelled. Written by that script: change the script and run\n"
        "// it, not this file.\n"
        "//\n"
        "//   image, relief  the cut-out and how far each part of it stands out, as files of this edition\n"
        "//   pixels         the cut-out's size as a picture\n"
        "//   size           and in the game, in metres\n"
        "//   hull           its convex outline in metres around its centre of area (x right, y up):\n"
        "//                  what the physics collides with\n"
        "//   middle         where the picture's middle lies from that centre\n"
        "//   area, hullArea what is opaque of it and what the outline encloses, in square metres\n"
        "export const MEASURED = {\n" + lines + ",\n};\n"
    )
    if args.sheet:
        height = 420
        tiles = [t.resize((round(t.width * height / t.height), height), Image.LANCZOS) for t in tiles]
        sheet = Image.new("RGB", (sum(t.width for t in tiles) + 24 * (len(tiles) + 1), height + 48), (38, 42, 66))
        x = 24
        for t in tiles:
            sheet.paste(t, (x, 24), t)
            x += t.width + 24
        sheet.save(args.sheet)


if __name__ == "__main__":
    main()
