# ACNE04 research run

This experimental ResNet-18 model scores four dataset-defined acne severity grades. It is not validated for diagnosis or patient care. It has no clear-skin or unrelated-image class: it will assign scores among the four grades even when none applies. It does not measure redness, oiliness, congestion, or hair features. The app's optional vision connection remains disabled unless explicitly configured.

## Dataset and split

The run used the [ACNE04 parquet mirror](https://huggingface.co/datasets/ramadan01/ACNE04) of the [original ACNE04 release](https://github.com/xpwu95/LDL). The original authors make the work available for academic use; the mirror says other uses, including commercial use, require separate rights. Do not redistribute the images or weights or deploy the model without establishing applicable rights.

The mirror contains 1,457 rows. Preparation found 38 repeated byte-identical rows and excluded eight unique image groups with conflicting grades. For identical images with consistent labels, any image appearing in the original test split was retained in test only. This left **1,411 unique images**, split as follows:

| Split | Mild | Moderate | Severe | Very severe | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Train | 337 | 414 | 120 | 87 | 958 |
| Validation | 60 | 73 | 21 | 15 | 169 |
| Test | 102 | 121 | 35 | 26 | 284 |

Validation was sampled from the remaining original training images, stratified by grade. Because of duplicate and conflict handling, the test set differs from the published fold-0 benchmark. Patient IDs were unavailable, so the split is image-disjoint rather than verified patient-disjoint. Re-encoded or visually similar duplicates may remain, and a patient may appear in multiple splits. Consequently, these results can overstate generalization.

## Training

The model started from the official torchvision ResNet-18 weights (`resnet18-f37072fd.pth`, SHA-256 `f37072fd47e89c5e827621c5baffa7500819f7896bbacec160b1a16c560e07ec`). Training used CPU PyTorch 2.16.0, seed 42, batch size 8, image size 128, AdamW and learning rate 0.0001. Two epochs were completed on the original images; the best checkpoint was then used to warm-start three additional epochs with a fresh optimizer. The warm-start checkpoint SHA-256 is `baacd61704cbb98b0346ab4e5894ebb6d5ba54e3d40d6d302ccbcd813a81a1c8`.

For the second stage, images were cached as lossless 128 × 128 PNGs. Each cached image was checked pixel-for-pixel against the original image after EXIF orientation, RGB conversion, and bilinear resizing. The epoch-2 starting checkpoint was evaluated as epoch 0 in the second stage; the checkpoint after the third additional epoch had the lowest validation loss and was selected. The test set was evaluated after selection.

## Held-out results

The selected model achieved **68.7% accuracy** and **0.623 macro-F1** on 284 test images. For the severe class, 11 of 35 examples were classified correctly. These numbers describe this modified research split; they are not an independently validated estimate for GLOWTICS users or different skin tones, devices, or lighting conditions. The full class counts, confusion matrix, and validation history are in [`results/acne04-research-metrics.json`](results/acne04-research-metrics.json).

Reproduction and data preparation commands are in the [vision README](README.md). Images, manifests, and checkpoints should remain outside the repository unless distribution rights have been established.
