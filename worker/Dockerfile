# set base image (host OS)
FROM python:3.11-slim

WORKDIR /worker

COPY . /worker

# Install any needed dependencies specified in requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

# Run the Python script
CMD ["python", "ingestion_worker.py"]