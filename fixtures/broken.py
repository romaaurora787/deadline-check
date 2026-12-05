from openai import OpenAI

client = OpenAI()
resp = client.responses.create(model="gpt-5", input="hello")
