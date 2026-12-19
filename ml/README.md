# Personal breath model experiment

Use **Use breath → Test breath timing**. With explicit participant consent, save separate trials locally under **ml/private/**. Collect at least three sessions from one player, restarting capture and calibrating each time. Mark ten natural cycles per session by feel or independent observation. Keep failures and record calibration success and rescue completion separately. Never put participant identifiers in filenames or share raw exports in Git.

The app computes each feature vector from up to three seconds of past chest measurements, requiring two seconds of contiguous coverage. Each exported row points back to its timestamped waveform through the trial start time. Invalid data clears the window. The features are two slopes, local relative position, variation, amplitude range and sample age. Normalization uses the player's calibration slope. Training and inference consume the same feature vectors.

With Python, NumPy and scikit-learn installed, run from the repository root:

    python ml/train.py ml/private/run1.json ml/private/run2.json ml/private/run3.json --out ml/private/model.json

The script holds out a whole session at a time. It fits scaling and class-balanced logistic regression on the other sessions, prints baseline and model metrics for the held-out session, then fits an experimental export on all supplied sessions. Each manual mark begins its named phase. The 200 ms region on either side is an approximate transition label. Only the marked interval contributes to evaluation. Latency is relative to manual onset and uses packet receipt time. The first matching predicted onset before the next mark counts as a hit. Review misses, wrong directions, duplicates and coverage alongside latency. The model abstains when its highest probability is below 0.65. These engineering choices still need physical validation.

Load the JSON with **Compare a local model**, then start a fresh trial. Predictions and class probabilities appear in the saved experiment rows, in the class order specified by the model. The game always uses its regular controller. An offline timing improvement alone does not establish that calibration or live completion improved. No real training set or validated coefficients ship with this repository.

For an isolated Python environment on Windows, run:

    python -m venv ml/private/venv
    ml/private/venv/Scripts/python -m pip install numpy scikit-learn

Use that Python executable for the training command above. The system Python on the development PC has incompatible NumPy and PyArrow installations.
