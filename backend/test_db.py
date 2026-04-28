from pymongo import MongoClient
from pymongo.errors import ConnectionFailure

MONGO_URI = "mongodb+srv://aroon22211:nitesh12@cluster0.odxinti.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"

def test_connection():
    print(f"Attempting to connect to: {MONGO_URI.split('@')[1]}") # Hide credentials
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
        # The ismaster command is cheap and does not require auth.
        client.admin.command('ismaster')
        print("Server available!")
        
        print("\nDatabases:")
        dbs = client.list_database_names()
        print(dbs)
        
        if 'carewell_ai' in dbs:
            print("\n'carewell_ai' database found.")
            db = client['carewell_ai']
            print("Collections:", db.list_collection_names())
            
            users_count = db.users.count_documents({})
            print(f"Users count: {users_count}")
        else:
            print("\n'carewell_ai' database NOT found.")
            print("MongoDB creates databases lazily. It will appear after the first user signs up.")

    except ConnectionFailure:
        print("Server not available")
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    test_connection()
